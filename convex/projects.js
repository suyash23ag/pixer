import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";

export const create = mutation({
    args: {
        title: v.string(),
        originalImageUrl: v.optional(v.string()),
        currentImageUrl: v.optional(v.string()),
        thumbnailUrl: v.optional(v.string()),
        width: v.number(),
        height: v.number(),
        canvasState: v.optional(v.any()),
        fileId: v.optional(v.string()) // Add fileId to store ImageKit file ID
    },
    handler: async(ctx, args) => {
        // Ensure we have a user row and the latest plan
        let user = await ctx.runQuery(internal.users.getCurrentUser).catch(() => null);
        if (!user) {
          // If the user row doesn't exist yet, create it with default values
          const identity = await ctx.auth.getUserIdentity();
          if (!identity) throw new Error("Not authenticated");
          const userId = await ctx.runMutation(internal.users.store, {});
          user = await ctx.db.get(userId);
        }
        
        // Get the user's current project count
        const projectCount = await ctx.db
            .query("projects")
            .withIndex("by_user", (q) => q.eq("userId", user._id))
            .collect();

        // Check project limits based on user's plan
        const isProduction = process.env.NODE_ENV === "production";
        const FREE_LIMIT = Number(process.env.NEXT_PUBLIC_FREE_PROJECT_LIMIT ?? (isProduction ? 4 : 1000));
        const PRO_LIMIT = Number(process.env.NEXT_PUBLIC_PRO_PROJECT_LIMIT ?? (isProduction ? 100 : 10000));

        if (user.plan !== "pro" && projectCount.length >= FREE_LIMIT) {
            throw new Error(
                `Free plan limited to ${FREE_LIMIT} projects. Upgrade to Pro for more.`
            );
        }

        if (user.plan === "pro" && projectCount.length >= PRO_LIMIT) { // Example limit for Pro
            throw new Error(
                `Pro plan limited to ${PRO_LIMIT} projects. Please contact support for higher limits.`
            );
        }

        const projectId = await ctx.db.insert("projects",{
            title: args.title,
            userId: user._id,
            originalImageUrl: args.originalImageUrl,
            currentImageUrl: args.currentImageUrl,
            thumbnailUrl: args.thumbnailUrl,
            fileId: args.fileId, // Store the ImageKit file ID
            width: args.width,
            height: args.height,
            canvasState: args.canvasState,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          });

        // Update user's project count
        await ctx.db.patch(user._id, {
            projectsUsed: user.projectsUsed + 1,
            lastActiveAt: Date.now(),
        });
        return projectId;
    },
});



export const getUserProjects = query({
    handler:async(ctx)=>{
        const user = await ctx.runQuery(internal.users.getCurrentUser);
        const projects= await ctx.db
        .query("projects")
        .withIndex("by_user_updated",(q)=>q.eq("userId",user._id))
        .order("desc")
.collect();
return projects;
    },
});


export const deleteProject = mutation({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);
    const project = await ctx.db.get(args.projectId);
    
    if (!project) {
      throw new Error("Project not found");
    }

    if (!user || project.userId !== user._id) {
      throw new Error("Access denied");
    }

    // If the project has a fileId, delete the file from ImageKit
    if (project.fileId) {
      try {
        await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/imagekit/delete`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ fileId: project.fileId }),
        });
      } catch (error) {
        console.error("Error deleting image from ImageKit:", error);
        // Continue with project deletion even if image deletion fails
      }
    }

    // Delete the project
    await ctx.db.delete(args.projectId);

    // Update user's project count
    await ctx.db.patch(user._id, {
      projectsUsed: Math.max(0, user.projectsUsed - 1),
      lastActiveAt: Date.now(),
    });

    return { success: true };
  },
});



export const getProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);
    const project = await ctx.db.get(args.projectId);
    
    if (!project) {
      throw new Error("Project not found");
    }

    if (!user || project.userId !== user._id) {
      throw new Error("Access denied");
    }

    return project;
  },
});

export const getProjects = query({
  args:{projectId:v.id('projects')},
handler:async(ctx, args)=> {
  const user = await ctx.runQuery(internal.users.getCurrentUser);

  const project = await ctx.db.get(args.projectId);
  if (!project) {
    throw new Error("Project not found");
  }
  if (!user || project.userId !== user._id) {
    throw new Error("Access denied");
  }

  return project;
},
});

// Update project canvas state and metadata
export const updateProject = mutation({
  args: {
    projectId: v.id("projects"),
    canvasState: v.optional(v.any()),
    width: v.optional(v.number()), // ← Add this
    height: v.optional(v.number()), // ← Add this
    currentImageUrl: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    activeTransformations: v.optional(v.string()),
    backgroundRemoved: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (!user || project.userId !== user._id) {
      throw new Error("Access denied");
    }
    
     // Only update provided fields
     const updateData = {};
     if (args.canvasState !== undefined)
      updateData.canvasState = args.canvasState;
    if (args.width !== undefined) updateData.width = args.width;
    if (args.height !== undefined) updateData.height = args.height;
    if (args.currentImageUrl !== undefined)
      updateData.currentImageUrl = args.currentImageUrl;
    if (args.thumbnailUrl !== undefined)
      updateData.thumbnailUrl = args.thumbnailUrl;
    if (args.activeTransformations !== undefined)
      updateData.activeTransformations = args.activeTransformations;
    if (args.backgroundRemoved !== undefined)
      updateData.backgroundRemoved = args.backgroundRemoved;

    await ctx.db.patch(args.projectId, updateData);

    // Update user's last active time
    await ctx.db.patch(user._id, {
      lastActiveAt: Date.now(),
    });

    return args.projectId;
  },
});