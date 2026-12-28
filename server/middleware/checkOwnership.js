import mongoose from "mongoose";
import Project from "../models/Project.js";
import logger from "../lib/logger.js";

// Middleware to check if the authenticated user owns the specified project
export const checkProjectOwnership = async (req, res, next) => {
  try {
    const projectId =
      req.params?.id ||
      req.params?.projectId ||
      req.query?.projectId ||
      req.body?.projectId;
    const userId = req.user?._id;

    if (!projectId) {
      return res.status(400).json({ success: false, message: "Project ID is required" });
    }

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({ success: false, message: "Invalid project ID" });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    if (String(project.userId) !== String(userId)) {
      return res.status(403).json({ success: false, message: "Unauthorized access to this project" });
    }

    next();
  } catch (error) {
    logger.error("Ownership check error:", error);
    res.status(500).json({ success: false, message: "Internal server error during ownership check" });
  }
};

