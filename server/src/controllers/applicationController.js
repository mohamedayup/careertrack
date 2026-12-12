
const applicationService = require('../services/applicationService');

async function createApplication(req, res, next) {
  try {
    const application = await applicationService.createApplication(
      req.user.id,
      req.body
    );

    return res.status(201).json({ application });
  } catch (err) {
    return next(err);
  }
}

async function listApplications(req, res, next) {
  try {
    const result = await applicationService.listApplications(
      req.user.id,
      req.query
    );

    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getApplication(req, res, next) {
  try {
    const application = await applicationService.getApplication(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({ application });
  } catch (err) {
    return next(err);
  }
}

async function updateApplication(req, res, next) {
  try {
    const application = await applicationService.updateApplication(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({ application });
  } catch (err) {
    return next(err);
  }
}

async function replaceApplication(req, res, next) {
  try {
    const application = await applicationService.replaceApplication(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({ application });
  } catch (err) {
    return next(err);
  }
}

async function deleteApplication(req, res, next) {
  try {
    const result = await applicationService.deleteApplication(
      req.user.id,
      req.params.id
    );

    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getDashboardStats(req, res, next) {
  try {
    const stats = await applicationService.getDashboardStats(
      req.user.id
    );

    return res.status(200).json({ stats });
  } catch (err) {
    return next(err);
  }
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

