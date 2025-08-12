"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  RotateCcw,
  RotateCw,
  Save,
  Loader2,
  Check,
  Maximize2,
  Type as TextIcon,
  Image as ImageIcon,
  Download,
  ChevronDown,
  BoxSelect,
  SlidersHorizontal,
  ImagePlus,
  Wand2,
  Crop as CropIcon,
  Maximize as ResizeIcon,
  Sparkles
} from "lucide-react";
import { Lock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";
import { useCanvas } from "@/context/context";
import { usePlanAccess } from "@/hooks/use-plan-access";
import UpgradeModal from "@/components/upgrade-modal";
// Fabric.js is dynamically imported to ensure it only runs on the client side
import { api } from "@/convex/_generated/api";
import { useConvexMutation, useConvexQuery } from "@/hooks/use-convex-query";
import { toast } from "sonner";

const TOOLS = [
  {
    id: "resize",
    label: "Resize",
    icon: ResizeIcon,
    isActive: true,
  },
  {
    id: "crop",
    label: "Crop",
    icon: CropIcon,
  },
  {
    id: "adjust",
    label: "Adjust",
    icon: SlidersHorizontal,
  },
  {
    id: "text",
    label: "Text",
    icon: TextIcon,
  },
  {
    id: "background",
    label: "AI Background",
    icon: ImagePlus,
    proOnly: true,
  },
  {
    id: "ai_extender",
    label: "AI Extend",
    icon: Maximize2,
    proOnly: true,
  },
  {
    id: "ai_edit",
    label: "AI Edit",
    icon: Sparkles,
    proOnly: true,
  },
];

const EXPORT_FORMATS = [
  {
    format: "PNG",
    quality: 1.0,
    label: "PNG (High Quality)",
    extension: "png",
  },
  {
    format: "JPEG",
    quality: 0.9,
    label: "JPEG (90% Quality)",
    extension: "jpg",
  },
  {
    format: "JPEG",
    quality: 0.8,
    label: "JPEG (80% Quality)",
    extension: "jpg",
  },
  {
    format: "WEBP",
    quality: 0.9,
    label: "WebP (90% Quality)",
    extension: "webp",
  },
];

export function EditorTopBar({ project }) {
  const router = useRouter();
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [restrictedTool, setRestrictedTool] = useState(null);
  const [isResetting, setIsResetting] = useState(false);
  const [isSavingImage, setIsSavingImage] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [showResetSuccess, setShowResetSuccess] = useState(false);

  // Undo/Redo state
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [isUndoRedoOperation, setIsUndoRedoOperation] = useState(false);

  const { activeTool, onToolChange, canvasEditor } = useCanvas();
  const { hasAccess, canExport, isFree } = usePlanAccess();

  // Use the loading states from the hooks
  const { mutate: updateProject, isLoading: isSaving } = useConvexMutation(
    api.projects.updateProject
  );
  const { data: user } = useConvexQuery(api.users.getCurrentUser);

  // Save canvas state to undo stack
  const saveToUndoStack = () => {
    if (!canvasEditor || isUndoRedoOperation) return;

    const canvasState = JSON.stringify(canvasEditor.toJSON());

    setUndoStack((prev) => {
      const newStack = [...prev, canvasState];
      // Limit undo stack to 20 items to prevent memory issues
      if (newStack.length > 20) {
        newStack.shift();
      }
      return newStack;
    });

    // Clear redo stack when new action is performed
    setRedoStack([]);
  };

  // Setup undo/redo listeners
  useEffect(() => {
    if (!canvasEditor) return;

    // Save initial state
    setTimeout(() => {
      if (canvasEditor && !isUndoRedoOperation) {
        const initialState = JSON.stringify(canvasEditor.toJSON());
        setUndoStack([initialState]);
      }
    }, 1000);

    const handleCanvasModified = () => {
      if (!isUndoRedoOperation) {
        // Debounce state saving to avoid too many saves
        setTimeout(() => {
          if (!isUndoRedoOperation) {
            saveToUndoStack();
          }
        }, 500);
      }
    };

    // Listen to canvas events that should trigger state save
    canvasEditor.on("object:modified", handleCanvasModified);
    canvasEditor.on("object:added", handleCanvasModified);
    canvasEditor.on("object:removed", handleCanvasModified);
    canvasEditor.on("path:created", handleCanvasModified);

    return () => {
      canvasEditor.off("object:modified", handleCanvasModified);
      canvasEditor.off("object:added", handleCanvasModified);
      canvasEditor.off("object:removed", handleCanvasModified);
      canvasEditor.off("path:created", handleCanvasModified);
    };
  }, [canvasEditor, isUndoRedoOperation]);

  // Undo function
  const handleUndo = async () => {
    if (!canvasEditor || undoStack.length <= 1) return;

    setIsUndoRedoOperation(true);

    try {
      // Move current state to redo stack
      const currentState = JSON.stringify(canvasEditor.toJSON());
      setRedoStack((prev) => [...prev, currentState]);

      // Remove last state from undo stack and apply the previous one
      const newUndoStack = [...undoStack];
      newUndoStack.pop(); // Remove current state
      const previousState = newUndoStack[newUndoStack.length - 1];

      if (previousState) {
        await canvasEditor.loadFromJSON(JSON.parse(previousState));
        canvasEditor.requestRenderAll();
        setUndoStack(newUndoStack);
        toast.success("Undid last action");
      }
    } catch (error) {
      console.error("Error during undo:", error);
      toast.error("Failed to undo action");
    } finally {
      setTimeout(() => setIsUndoRedoOperation(false), 100);
    }
  };

  // Redo function
  const handleRedo = async () => {
    if (!canvasEditor || redoStack.length === 0) return;

    setIsUndoRedoOperation(true);

    try {
      // Get the latest state from redo stack
      const newRedoStack = [...redoStack];
      const nextState = newRedoStack.pop();

      if (nextState) {
        // Save current state to undo stack
        const currentState = JSON.stringify(canvasEditor.toJSON());
        setUndoStack((prev) => [...prev, currentState]);

        // Apply the redo state
        await canvasEditor.loadFromJSON(JSON.parse(nextState));
        canvasEditor.requestRenderAll();
        setRedoStack(newRedoStack);
        toast.success("Redid last action");
      }
    } catch (error) {
      console.error("Error during redo:", error);
      toast.error("Failed to redo action");
    } finally {
      setTimeout(() => setIsUndoRedoOperation(false), 100);
    }
  };

  const handleBackToDashboard = () => {
    router.push("/dashboard");
  };

  // Handle tool change with access control
  const handleToolChange = (toolId) => {
    if (!hasAccess(toolId)) {
      setRestrictedTool(toolId);
      setShowUpgradeModal(true);
      return;
    }
    onToolChange(toolId);
  };

  // Manual save functionality
  const handleManualSave = async () => {
    if (!canvasEditor || !project) {
      toast.error("Canvas not ready for saving");
      return;
    }
    
    setIsSavingImage(true);
    setShowSaveSuccess(false);

    try {
      setIsSaving(true);
      const canvasJSON = canvasEditor.toJSON();
      
      // Get the current image data URL
      const dataUrl = canvasEditor.toDataURL({
        format: 'png',
        quality: 0.8,
        multiplier: 1
      });

      await updateProject({
        projectId: project._id,
        canvasState: canvasJSON,
        currentImageUrl: dataUrl // Update the preview image
      });
      
      // Update undo stack with the saved state
      setUndoStack(prev => {
        const newStack = [...prev, JSON.stringify(canvasJSON)];
        if (newStack.length > 20) newStack.shift();
        return newStack;
      });
      
      setShowSaveSuccess(true);
      setTimeout(() => setShowSaveSuccess(false), 2000);
      toast.success("Project saved successfully!");
    } catch (error) {
      console.error("Error saving project:", error);
      toast.error("Failed to save project. Please try again.");
    } finally {
      setIsSaving(false);
      setIsSavingImage(false);
    }
  };

  // Save canvas as image file
  const handleSaveImage = async (format = 'png', quality = 0.9) => {
    if (!canvasEditor || !project) {
      toast.error("Canvas not ready for saving");
      return null;
    }

    try {
      setIsExporting(true);
      
      // Store current canvas state for restoration
      const currentZoom = canvasEditor.getZoom();
      const currentViewportTransform = [...canvasEditor.viewportTransform];

      // Reset zoom and viewport for accurate export
      canvasEditor.setZoom(1);
      canvasEditor.setViewportTransform([1, 0, 0, 1, 0, 0]);
      canvasEditor.setDimensions({
        width: project.width,
        height: project.height,
      });
      canvasEditor.requestRenderAll();

      // Export the canvas
      const dataURL = canvasEditor.toDataURL({
        format: format.toLowerCase(),
        quality: quality,
        multiplier: 1,
      });

      // Restore original canvas state
      canvasEditor.setZoom(currentZoom);
      canvasEditor.setViewportTransform(currentViewportTransform);
      canvasEditor.setDimensions({
        width: project.width * currentZoom,
        height: project.height * currentZoom,
      });
      canvasEditor.requestRenderAll();

      return dataURL;
    } catch (error) {
      console.error("Error saving image:", error);
      toast.error("Failed to save image. Please try again.");
      return null;
    } finally {
      setIsExporting(false);
    }
  };

  // Export canvas as image
  const handleExport = async (exportConfig) => {
    // Check export limits for free users
    if (!canExport(user?.exportsThisMonth || 0)) {
      setRestrictedTool("export");
      setShowUpgradeModal(true);
      return;
    }

    try {
      const dataURL = await handleSaveImage(
        exportConfig.format.toLowerCase(),
        exportConfig.quality
      );

      if (dataURL) {
        // Download the image
        const link = document.createElement("a");
        const extension = exportConfig.extension || exportConfig.format.toLowerCase();
        link.download = `${project.title}.${extension}`;
        link.href = dataURL;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast.success(`Image exported as ${exportConfig.format}!`);
      }
    } catch (error) {
      console.error("Error exporting image:", error);
      toast.error("Failed to export image. Please try again.");
    }
  };

  // Reset canvas to original state
  const handleResetToOriginal = async () => {
    if (!canvasEditor || !project || !project.originalImageUrl) {
      toast.error("No original image found to reset to");
      return;
    }
    
    setIsResetting(true);
    setShowResetSuccess(false);

    try {
      setIsSaving(true);
      // Clear canvas and reset state
      canvasEditor.clear();
      canvasEditor.backgroundColor = "#ffffff";
      canvasEditor.backgroundImage = null;

      // Load original image using dynamically imported fabric
      const fabricModule = await import('fabric');
      const fabricLib = fabricModule.default || fabricModule;
      const fabricImage = await new Promise((resolve, reject) => {
        try {
          if (typeof fabricLib.Image.fromURL === 'function') {
            fabricLib.Image.fromURL(
              project.originalImageUrl,
              (img) => (img ? resolve(img) : reject(new Error('Failed to load image'))),
              { crossOrigin: 'anonymous' }
            );
          } else {
            reject(new Error('fabric.Image.fromURL is not available'));
          }
        } catch (err) {
          reject(err);
        }
      });

      // Calculate proper scaling
      const imgAspectRatio = fabricImage.width / fabricImage.height;
      const canvasAspectRatio = project.width / project.height;
      let scaleX, scaleY;

      if (imgAspectRatio > canvasAspectRatio) {
        scaleX = project.width / fabricImage.width;
        scaleY = scaleX;
      } else {
        scaleY = project.height / fabricImage.height;
        scaleX = scaleY;
      }

      // Scale down if needed to fit within canvas with some padding
      const maxScale = Math.min(scaleX, scaleY) * 0.9; // 90% of the maximum scale that fits
      scaleX = maxScale;
      scaleY = maxScale;

      // Position and add the image
      fabricImage.set({
        left: project.width / 2,
        top: project.height / 2,
        originX: 'center',
        originY: 'center',
        scaleX,
        scaleY
      });

      canvasEditor.add(fabricImage);
      canvasEditor.setActiveObject(fabricImage);
      canvasEditor.requestRenderAll();

      // Save the reset state
      const canvasJSON = canvasEditor.toJSON();
      await updateProject({
        projectId: project._id,
        canvasState: canvasJSON,
        currentImageUrl: project.originalImageUrl
      });

      // Reset undo/redo stacks
      setUndoStack([JSON.stringify(canvasJSON)]);
      setRedoStack([]);

      setShowResetSuccess(true);
      setTimeout(() => setShowResetSuccess(false), 2000);
    } catch (error) {
      console.error("Error resetting to original:", error);
      toast.error("Failed to reset to original image");
    } finally {
      setIsSaving(false);
      setIsResetting(false);
    }
  };

  // Check if undo/redo is available
  const canUndo = undoStack.length > 1;
  const canRedo = redoStack.length > 0;

  return (
    <>
      <div className="border-b px-6 py-3">
        {/* Header Row */}
        <div className="flex items-center justify-between mb-4">
          {/* Left: Back button and project name */}
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToDashboard}
              className="text-white hover:text-gray-300"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              All Projects
            </Button>
          </div>

          <h1 className="font-extrabold capitalize">{project.title}</h1>

          {/* Right: Actions */}
          <div className="flex items-center gap-3">
            {/* Reset Button */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetToOriginal}
                disabled={isSaving || !project.originalImageUrl || isResetting}
                className={`gap-2 relative overflow-hidden transition-all ${isResetting ? 'pr-10' : ''} ${showResetSuccess ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' : ''}`}
              >
                {isResetting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Resetting</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    <span>Reset</span>
                  </>
                )}
              </Button>
              <AnimatePresence>
                {showResetSuccess && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="absolute -right-2 -top-2 bg-green-500 text-white rounded-full p-1"
                  >
                    <Check className="h-3 w-3" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Manual Save Button */}
            <div className="relative">
              <Button
                variant="primary"
                size="sm"
                onClick={handleManualSave}
                disabled={isSaving || !canvasEditor || isSavingImage}
                className={`gap-2 relative overflow-hidden transition-all ${isSavingImage ? 'pr-10' : ''} ${showSaveSuccess ? 'bg-green-600 hover:bg-green-600' : ''}`}
              >
                {isSavingImage ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save</span>
                  </>
                )}
              </Button>
              <AnimatePresence>
                {showSaveSuccess && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute -right-2 -top-2 bg-green-500 text-white rounded-full p-1"
                  >
                    <Check className="h-3 w-3" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Save Image Button */}
            <motion.div 
              className="relative"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const dataURL = await handleSaveImage('png', 0.9);
                  if (dataURL) {
                    const link = document.createElement("a");
                    link.download = `${project.title}.png`;
                    link.href = dataURL;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    
                    // Show success animation
                    setShowSaveSuccess(true);
                    setTimeout(() => setShowSaveSuccess(false), 2000);
                    toast.success("Image saved successfully!");
                  }
                }}
                disabled={isExporting || !canvasEditor}
                className={`gap-2 relative overflow-hidden ${isExporting ? 'pr-10' : ''} ${showSaveSuccess ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' : ''}`}
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>Save Image</span>
                  </>
                )}
                <AnimatePresence>
                  {showSaveSuccess && (
                    <motion.span
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="absolute right-2 text-green-500"
                    >
                      <Check className="h-4 w-4" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </motion.div>

            {/* Export Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="glass"
                  size="sm"
                  disabled={isExporting || !canvasEditor}
                  className="gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-56 bg-slate-800 border-slate-700"
              >
                <div className="px-3 py-2 text-sm text-white/70">
                  Export Resolution: {project.width} × {project.height}px
                </div>

                <DropdownMenuSeparator className="bg-slate-700" />

                {EXPORT_FORMATS.map((config, index) => (
                  <DropdownMenuItem
                    key={index}
                    onClick={() => handleExport(config)}
                    className="text-white hover:bg-slate-700 cursor-pointer flex items-center gap-2"
                  >
                    <ImageIcon className="h-4 w-4" />
                    <div className="flex-1">
                      <div className="font-medium">{config.label}</div>
                      <div className="text-xs text-white/50">
                        {config.format} • {Math.round(config.quality * 100)}%
                        quality
                      </div>
                    </div>
                  </DropdownMenuItem>
                ))}

                <DropdownMenuSeparator className="bg-slate-700" />

                {/* Export Limit Info for Free Users */}
                {isFree && (
                  <div className="px-3 py-2 text-xs text-white/50">
                    Free Plan: {user?.exportsThisMonth || 0}/20 exports this
                    month
                    {(user?.exportsThisMonth || 0) >= 20 && (
                      <div className="text-amber-400 mt-1">
                        Upgrade to Pro for unlimited exports
                      </div>
                    )}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Tools Row */}
        <div className="flex items-center justify-between">
          {/* Tools */}
          <div className="flex items-center gap-2">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              const isActive = activeTool === tool.id;
              const hasToolAccess = hasAccess(tool.id);

              return (
                <Button
                  key={tool.id}
                  variant={isActive ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleToolChange(tool.id)}
                  className={`gap-2 relative ${
                    isActive
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "text-white hover:text-gray-300 hover:bg-gray-100"
                  } ${!hasToolAccess ? "opacity-60" : ""}`}
                >
                  <Icon className="h-4 w-4" />
                  {tool.label}
                  {tool.proOnly && !hasToolAccess && (
                    <Lock className="h-3 w-3 text-amber-400" />
                  )}
                </Button>
              );
            })}
          </div>

          {/* Right side controls */}
          <div className="flex items-center gap-4">
            {/* Undo/Redo */}
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className={`text-white ${!canUndo ? "opacity-50 cursor-not-allowed" : "hover:bg-slate-700"}`}
                onClick={handleUndo}
                disabled={!canUndo || isUndoRedoOperation}
                title={`Undo (${undoStack.length - 1} actions available)`}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`text-white ${!canRedo ? "opacity-50 cursor-not-allowed" : "hover:bg-slate-700"}`}
                onClick={handleRedo}
                disabled={!canRedo || isUndoRedoOperation}
                title={`Redo (${redoStack.length} actions available)`}
              >
                <RotateCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => {
          setShowUpgradeModal(false);
          setRestrictedTool(null);
        }}
        restrictedTool={restrictedTool}
        reason={
          restrictedTool === "export"
            ? "Free plan is limited to 20 exports per month. Upgrade to Pro for unlimited exports."
            : undefined
        }
      />
    </>
  );
}

export default EditorTopBar;