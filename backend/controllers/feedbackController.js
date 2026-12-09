const {
  User,
  Feedback,
  Event,
  Position,
  OrganizationalUnit,
} = require("../models/schema");

const { v4: uuidv4 } = require("uuid");

// Add Feedback
exports.addFeedback = async (req, res) => {
  try {
    const {
      type,
      target_type,
      target_id,
      rating,
      comments,
      is_anonymous,
    } = req.body;

    if (!type || !target_type || !target_id) {
      return res.status(400).json({
        message: "Missing required fields",
      });
    }

    const targetModels = {
      User,
      Event,
      "Club/Organization": OrganizationalUnit,
      POR: Position,
    };

    const TargetModel = targetModels[target_type];

    if (!TargetModel) {
      return res.status(400).json({
        message: "Invalid target type",
      });
    }

    const feedback = new Feedback({
      feedback_id: uuidv4(),
      type,
      target_type,
      target_id,
      feedback_by: req.user._id,
      rating,
      comments,
      is_anonymous:
        is_anonymous === "true" || is_anonymous === true,
    });

    await feedback.save();

    return res.status(201).json({
      message: "Feedback submitted successfully",
      feedback,
    });
  } catch (error) {
    console.error("Error adding feedback:", error);

    return res.status(500).json({
      message: "Failed to submit feedback",
    });
  }
};

// Get Target IDs
exports.getTargetIds = async (req, res) => {
  try {
    const users = await User.find(
      { role: "STUDENT" },
      "_id user_id personal_info.name"
    );

    const events = await Event.find({}, "_id title");

    const organizational_units =
      await OrganizationalUnit.find({}, "_id name");

    const positions = await Position.find({})
      .populate("unit_id", "name")
      .select("_id title unit_id");

    const formattedUsers = users.map((user) => ({
      _id: user._id,
      name: user.personal_info.name,
      user_id: user.user_id,
    }));

    const formattedPositions = positions.map(
      (position) => ({
        _id: position._id,
        title: position.title,
        unit: position.unit_id
          ? position.unit_id.name
          : "N/A",
      })
    );

    return res.json({
      users: formattedUsers,
      events,
      organizational_units,
      positions: formattedPositions,
    });
  } catch (error) {
    console.error(
      "Error fetching target ID:",
      error
    );

    return res.status(500).json({
      message: "Failed to fetch target IDs",
    });
  }
};

// View Feedback
exports.viewFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find()
      .populate(
        "feedback_by",
        "personal_info.name username"
      )
      .sort({ created_at: -1 });

    const populatedFeedback =
      await Promise.all(
        feedback.map(async (fb) => {
          let targetData = null;

          switch (fb.target_type) {
            case "User":
              targetData =
                await User.findById(
                  fb.target_id
                ).select(
                  "personal_info.name user_id username"
                );
              break;

            case "Event": {
              const event =
                await Event.findById(
                  fb.target_id
                ).select(
                  "title organizing_unit_id"
                );

              if (event) {
                const orgUnit =
                  await OrganizationalUnit.findById(
                    event.organizing_unit_id
                  ).select("name");

                targetData = {
                  title: event.title,
                  organizing_unit: orgUnit
                    ? orgUnit.name
                    : "N/A",
                };
              }

              break;
            }

            case "Club/Organization": {
              const org =
                await OrganizationalUnit.findById(
                  fb.target_id
                ).select(
                  "name parent_unit_id"
                );

              if (org) {
                const parent =
                  await OrganizationalUnit.findById(
                    org.parent_unit_id
                  ).select("name");

                targetData = {
                  name: org.name,
                  parent: parent
                    ? parent.name
                    : "N/A",
                };
              }

              break;
            }

            case "POR": {
              const position =
                await Position.findById(
                  fb.target_id
                ).select(
                  "title unit_id"
                );

              if (position) {
                const unit =
                  await OrganizationalUnit.findById(
                    position.unit_id
                  ).select("name");

                targetData = {
                  title: position.title,
                  unit: unit
                    ? unit.name
                    : "N/A",
                };
              }

              break;
            }

            default:
              targetData = null;
          }

          const fbObj = fb.toObject();

          if (fbObj.is_anonymous) {
            fbObj.feedback_by = null;
          }

          fbObj.target_data = targetData;

          return fbObj;
        })
      );

    return res
      .status(200)
      .json(populatedFeedback);
  } catch (error) {
    console.error(
      "Error viewing feedback:",
      error
    );

    return res.status(500).json({
      message: "Failed to retrieve feedback",
    });
  }
};

// Mark Resolved
exports.markResolved = async (req, res) => {
  const feedbackId = req.params.id;

  const {
    actions_taken,
    resolved_by,
  } = req.body;

  if (
    !actions_taken ||
    actions_taken.trim() === ""
  ) {
    return res.status(400).json({
      error:
        "Resolution comment is required.",
    });
  }

  try {
    const feedback =
      await Feedback.findById(
        feedbackId
      );

    if (!feedback) {
      return res.status(404).json({
        error: "Feedback not found",
      });
    }

    if (feedback.is_resolved) {
      return res.status(400).json({
        error:
          "Feedback is already resolved.",
      });
    }

    feedback.is_resolved = true;
    feedback.resolved_at = new Date();
    feedback.actions_taken =
      actions_taken;
    feedback.resolved_by =
      resolved_by;

    await feedback.save();

    return res.json({
      success: true,
      message:
        "Feedback marked as resolved.",
    });
  } catch (err) {
    console.error(
      "Error updating feedback:",
      err
    );

    return res.status(500).json({
      error: "Server error",
    });
  }
};

// Get User Feedbacks
exports.getUserFeedbacks = async (
  req,
  res
) => {
  const userId = req.params.userId;

  // People may only list the feedback they wrote themselves.
  if (String(userId) !== String(req.user._id)) {
    return res.status(403).json({
      message: "Forbidden: you can only view your own feedback.",
    });
  }

  try {
    const userFeedbacks =
      await Feedback.find({
        feedback_by: userId,
      }).populate(
        "resolved_by",
        "personal_info.name username user_id"
      );

    return res.json(userFeedbacks);
  } catch (err) {
    console.error(
      "Failed to get user Feedbacks:",
      err
    );

    return res.status(500).json({
      message:
        "Failed to get user Feedbacks.",
    });
  }
};