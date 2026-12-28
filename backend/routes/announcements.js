const express = require("express");
const router = express.Router();

const isAuthenticated = require("../middlewares/isAuthenticated");
const authorizeRole = require("../middlewares/authorizeRole");
const { ROLE_GROUPS } = require("../utils/roles");
const announcementController = require("../controllers/announcementController");

// Only admin roles may post announcements.
router.post(
  "/",
  isAuthenticated,
  authorizeRole(ROLE_GROUPS.ADMIN),
  announcementController.createAnnouncement,
);

// GET / - list announcements with filtering, search, pagination and sorting
router.get("/", announcementController.getAnnouncements);

// GET /:id - fetch a single announcement by id
router.get("/:id", announcementController.getAnnouncementById);

// PUT /:id - update an announcement by id
// Only admin roles, and only the author (checked in the controller), may edit.
router.put(
  "/:id",
  isAuthenticated,
  authorizeRole(ROLE_GROUPS.ADMIN),
  announcementController.updateAnnouncement,
);

// DELETE /:id - delete an announcement by id
// Only admin roles, and only the author (checked in the controller), may delete.
router.delete(
  "/:id",
  isAuthenticated,
  authorizeRole(ROLE_GROUPS.ADMIN),
  announcementController.deleteAnnouncement,
);

module.exports = router;
