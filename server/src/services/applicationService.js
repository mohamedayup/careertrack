
const mongoose = require('mongoose');
const Application = require('../models/Application');
const createHttpError = require('../utils/httpError');

const MAX_ACTIVITY_EVENTS = 100;

const EDITABLE_FIELDS = [
  'companyName',
  'jobTitle',
  'location',
  'jobType',
  'jobUrl',
  'salary',
  'appliedDate',
  'status',
  'notes',
  'interviewDate',
];

const SORT_FIELDS = new Set([
  'appliedDate',
  'companyName',
  'jobTitle',
  'status',
  'createdAt',
  'updatedAt',
]);

function badRequest(message) {
  return createHttpError(400, 'VALIDATION_ERROR', message);
}

function notFound() {
  return createHttpError(404, 'NOT_FOUND', 'Application not found');
}

function validateOwnerId(ownerId) {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) {
    throw createHttpError(401, 'UNAUTHORIZED', 'Authentication required');
  }
}

function validateApplicationId(applicationId) {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw badRequest('Invalid application ID');
  }
}

// Keep history bounded while retaining the newest events.
function addActivity(application, event) {
  application.activity.push({
    ...event,
    createdAt: new Date(),
  });

  if (application.activity.length > MAX_ACTIVITY_EVENTS) {
    application.activity.splice(
      0,
      application.activity.length - MAX_ACTIVITY_EVENTS
    );
  }
}

// Detect actual field changes after Mongoose casts the supplied values.
function getChangedFields(application, data) {
  return Object.keys(data).filter((field) =>
    application.isModified(field)
  );
}

function recordStatusChange(application, previousStatus) {
  if (application.status === previousStatus) return false;

  addActivity(application, {
    eventType: 'status_changed',
    message: `Status changed from ${previousStatus} to ${application.status}`,
    fromStatus: previousStatus,
    toStatus: application.status,
  });

  return true;
}

function buildListOptions(query = {}) {
  const allowedQueryFields = new Set([
    'search',
    'status',
    'sortBy',
    'order',
    'page',
    'limit',
  ]);

  for (const field of Object.keys(query)) {
    if (!allowedQueryFields.has(field)) {
      throw badRequest(`Unsupported query parameter: ${field}`);
    }
  }

  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);

  if (!Number.isInteger(page) || page < 1) {
    throw badRequest('page must be a positive integer');
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw badRequest('limit must be an integer between 1 and 100');
  }

  const sortBy = query.sortBy || 'appliedDate';

  if (!SORT_FIELDS.has(sortBy)) {
    throw badRequest(
      `sortBy must be one of: ${[...SORT_FIELDS].join(', ')}`
    );
  }

  const order = query.order || 'desc';

  if (!['asc', 'desc'].includes(order)) {
    throw badRequest('order must be either asc or desc');
  }

  const filter = {};

  if (query.status !== undefined) {
    if (
      typeof query.status !== 'string' ||
      !Application.STATUSES.includes(query.status)
    ) {
      throw badRequest(
        `status must be one of: ${Application.STATUSES.join(', ')}`
      );
    }

    filter.status = query.status;
  }

  if (query.search !== undefined) {
    if (typeof query.search !== 'string') {
      throw badRequest('search must be a string');
    }

    const search = query.search.trim();

    if (search.length > 100) {
      throw badRequest('search must be at most 100 characters');
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchPattern = new RegExp(escaped, 'i');

      filter.$or = [
        { companyName: searchPattern },
        { jobTitle: searchPattern },
        { location: searchPattern },
      ];
    }
  }

  return {
    filter,
    page,
    limit,
    sort: {
      [sortBy]: order === 'asc' ? 1 : -1,
    },
  };
}

async function createApplication(ownerId, data) {
  validateOwnerId(ownerId);

  const application = new Application({
    ...data,
    userId: ownerId,
    activity: [],
  });

  addActivity(application, {
    eventType: 'created',
    message: 'Application created',
  });

  await application.save();

  return application;
}

async function listApplications(ownerId, query) {
  validateOwnerId(ownerId);

  const { filter, page, limit, sort } = buildListOptions(query);

  const ownerFilter = {
    userId: ownerId,
    ...filter,
  };

  const [applications, total] = await Promise.all([
    Application.find(ownerFilter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Application.countDocuments(ownerFilter),
  ]);

  return {
    applications,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function getApplication(ownerId, applicationId) {
  validateOwnerId(ownerId);
  validateApplicationId(applicationId);

  const application = await Application.findOne({
    _id: applicationId,
    userId: ownerId,
  }).lean();

  if (!application) throw notFound();

  return application;
}

async function updateApplication(ownerId, applicationId, data) {
  validateOwnerId(ownerId);
  validateApplicationId(applicationId);

  const application = await Application.findOne({
    _id: applicationId,
    userId: ownerId,
  });

  if (!application) throw notFound();

  const previousStatus = application.status;

  application.set(data);

  const changedFields = getChangedFields(application, data);

  if (changedFields.length === 0) {
    return application;
  }

  recordStatusChange(application, previousStatus);

  const otherChangedFields = changedFields.filter(
    (field) => field !== 'status'
  );

  if (otherChangedFields.length > 0) {
    addActivity(application, {
      eventType: 'details_updated',
      message: 'Application details updated',
    });
  }

  await application.save();

  return application;
}

async function replaceApplication(ownerId, applicationId, data) {
  validateOwnerId(ownerId);
  validateApplicationId(applicationId);

  const application = await Application.findOne({
    _id: applicationId,
    userId: ownerId,
  });

  if (!application) throw notFound();

  const previousStatus = application.status;

  const replacement = {
    companyName: data.companyName,
    jobTitle: data.jobTitle,
    appliedDate: data.appliedDate ?? new Date(),
    status: data.status ?? 'Applied',

    // Omitted optional fields are cleared during a full replacement.
    location: data.location,
    jobType: data.jobType,
    jobUrl: data.jobUrl,
    salary: data.salary,
    notes: data.notes,
    interviewDate: data.interviewDate,
  };

  application.set(replacement);

  const changedFields = getChangedFields(application, replacement);

  if (changedFields.length > 0) {
    recordStatusChange(application, previousStatus);

    addActivity(application, {
      eventType: 'replaced',
      message: 'Application details replaced',
    });
  }

  await application.save();

  return application;
}

async function deleteApplication(ownerId, applicationId) {
  validateOwnerId(ownerId);
  validateApplicationId(applicationId);

  const application = await Application.findOneAndDelete({
    _id: applicationId,
    userId: ownerId,
  });

  if (!application) throw notFound();

  return {
    message: 'Application deleted successfully',
  };
}

async function getDashboardStats(ownerId) {
  validateOwnerId(ownerId);

  const now = new Date();

  const monthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  const [result] = await Application.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(ownerId),
      },
    },
    {
      $facet: {
        statusCounts: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
            },
          },
        ],

        totalApplications: [
          { $count: 'count' },
        ],

        monthlyApplications: [
          {
            $match: {
              appliedDate: { $gte: monthStart },
            },
          },
          { $count: 'count' },
        ],

        upcomingInterviews: [
          {
            $match: {
              interviewDate: { $gte: now },
              status: 'Interview',
            },
          },
          { $sort: { interviewDate: 1 } },
          { $limit: 5 },
          {
            $project: {
              companyName: 1,
              jobTitle: 1,
              interviewDate: 1,
              location: 1,
              status: 1,
            },
          },
        ],

        recentApplications: [
          { $sort: { appliedDate: -1, createdAt: -1 } },
          { $limit: 5 },
          {
            $project: {
              companyName: 1,
              jobTitle: 1,
              status: 1,
              appliedDate: 1,
              location: 1,
            },
          },
        ],
      },
    },
  ]);

  const statusCounts = Object.fromEntries(
    Application.STATUSES.map((status) => [status, 0])
  );

  for (const item of result?.statusCounts || []) {
    statusCounts[item._id] = item.count;
  }

  const totalApplications =
    result?.totalApplications[0]?.count || 0;

  const interviews = statusCounts.Interview;
  const offers = statusCounts.Offer;

  const percentage = (value, total) =>
    total > 0
      ? Number(((value / total) * 100).toFixed(1))
      : 0;

  return {
    totalApplications,

    interviews,
    assessments: statusCounts.Assessment,
    offers,
    rejections: statusCounts.Rejected,

    applicationsThisMonth:
      result?.monthlyApplications[0]?.count || 0,

    interviewRate: percentage(interviews, totalApplications),
    offerRate: percentage(offers, totalApplications),

    statusCounts,

    upcomingInterviews:
      result?.upcomingInterviews || [],

    recentApplications:
      result?.recentApplications || [],
  };
}

module.exports = {
  createApplication,
  listApplications,
  getApplication,
  updateApplication,
  replaceApplication,
  deleteApplication,
  getDashboardStats,
};
