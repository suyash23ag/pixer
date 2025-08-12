import { useCanvas } from "@/context/context";
import { api } from "@/convex/_generated/api";
import { useConvexMutation } from "@/hooks/use-convex-query";
import React, { useEffect, useRef, useState } from "react";

// Fabric.js will be dynamically imported when the component mounts

function CanvasEditor({ project }) {
  const canvasRef = useRef();
  const containerRef = useRef();
  const fabricInstanceRef = useRef(null);
  const initializedRef = useRef(false);
  const fabricLibRef = useRef(null);
  const { canvasEditor, setCanvasEditor, activeTool, onToolChange } =
    useCanvas();
  const [isLoading, setIsLoading] = useState(true);

  const { mutate: updateProject } = useConvexMutation(
    api.projects.updateProject
  );

  const calculateViewportScale = () => {
    if (!containerRef.current || !project) return 1;
    const container = containerRef.current;
    const containerWidth = container.clientWidth - 40;
    const containerHeight = container.clientHeight - 40;
    const scaleX = containerWidth / project.width;
    const scaleY = containerHeight / project.height;
    return Math.min(scaleX, scaleY, 1);
  };

  useEffect(() => {
    if (!canvasRef.current || !project || typeof window === 'undefined') return;
    
    let cancelled = false;
    let fabricInstance = null;

    const initializeCanvas = async () => {
      try {
        setIsLoading(true);

        if (initializedRef.current) {
          setIsLoading(false);
          return;
        }

        // Dynamically import fabric only on the client side
        const fabricModule = await import('fabric');
        fabricInstance = fabricModule.default || fabricModule;
        fabricLibRef.current = fabricInstance;
        
        if (cancelled) return;
        
        // Defer to next frame to ensure <canvas> is mounted and has a context
        await new Promise((r) => requestAnimationFrame(r));

        // Defensive: dispose any existing Fabric instance
        const el = canvasRef.current;
        const maybeExisting = (el && (el.__fabric || el.fabric || el._fabricCanvas || el.__canvas)) || null;
        if (maybeExisting && typeof maybeExisting.dispose === "function") {
          try { maybeExisting.dispose(); } catch (_) {}
        }

        let canvas = fabricInstanceRef.current;
        if (!canvas) {
          // Use the dynamically imported fabric instance
          canvas = new fabricInstance.Canvas(canvasRef.current, {
            width: project.width,
            height: project.height,
            backgroundColor: "#ffffff",
            preserveObjectStacking: true,
            controlsAboveOverlay: true,
            selection: true,
            hoverCursor: "move",
            moveCursor: "move",
            defaultCursor: "default",
            allowTouchScrolling: false,
            renderOnAddRemove: true,
            skipTargetFind: false,
            enableRetinaScaling: true,
          });
          
          // Track instance to avoid double initialization and for reliable cleanup
          fabricInstanceRef.current = canvas;
          setCanvasEditor(canvas);
        }
      } catch (e) {
        console.error("Failed to initialize fabric canvas:", e);
        if (cancelled) return;
        
        // If Fabric thinks it's already initialized, reuse the discovered instance
        const el2 = canvasRef.current;
        const existing = (el2 && (el2.__fabric || el2.fabric || el2._fabricCanvas || el2.__canvas)) || null;
        if (existing) {
          fabricInstanceRef.current = existing;
          setCanvasEditor(existing);
        } else {
          console.error("Could not recover from fabric initialization error:", e);
          return;
        }
      }

      if (cancelled) return;
      
      // Sync both lower and upper canvas layers
      const canvas = fabricInstanceRef.current;
      if (canvas) {
        // Calculate viewport scale just-in-time to ensure scope correctness
        const viewportScale = calculateViewportScale();
        canvas.setDimensions(
          {
            width: project.width * viewportScale,
            height: project.height * viewportScale,
          },
          { cssOnly: true }
        );

        canvas.setZoom(viewportScale);

        // Avoid manual DPI manipulation to prevent context reset; Fabric handles retina internally

        // First try to load saved canvas state (only if it has objects)
        let loadedFromState = false;
        if (project.canvasState && project.canvasState.objects && project.canvasState.objects.length > 0) {
          try {
            await canvas.loadFromJSON(project.canvasState);
            
            // Check if objects were loaded successfully and have valid dimensions
            const loadedObjects = canvas.getObjects();
            const validObjects = loadedObjects.filter(obj => {
              if (obj.type === 'image') {
                return obj.width > 0 && obj.height > 0;
              }
              return true;
            });
            
            if (validObjects.length > 0 && validObjects.length === loadedObjects.length) {
              if (!(cancelled || fabricInstanceRef.current !== canvas)) {
                loadedFromState = true;
                canvas.requestRenderAll();
              }
            } else {
              console.warn("Canvas state contains invalid objects, falling back to base image");
              loadedFromState = false;
              // Clear the canvas to prevent rendering errors
              canvas.clear();
            }
          } catch (error) {
            console.error("Error loading canvas state:", error);
            loadedFromState = false;
          }
        }

      // If no valid state, load the base image
      if (!loadedFromState && (project.currentImageUrl || project.originalImageUrl)) {
        try {
           const imageUrl = "https://images.unsplash.com/photo-1506744038136-46273834b3fb";
           console.log('[DEBUG] Project:', project);
           console.log('[DEBUG] imageUrl to load:', imageUrl);
          // Ensure fabric library is available
          let fabricLib = fabricLibRef.current;
          if (!fabricLib) {
            const fm = await import('fabric');
            fabricLib = fm.default || fm;
            fabricLibRef.current = fabricLib;
          }

          // Always clear canvas before adding image/fallback
           canvas.clear();
           console.log('[DEBUG] Attempting to load image with fabric.Image.fromURL (crossOrigin: anonymous)');
           let fabricImage = null;
           let loadError = null;
           // Try with crossOrigin: 'anonymous' first
           try {
             fabricImage = await new Promise((resolve, reject) => {
               if (typeof fabricLib.Image.fromURL === 'function') {
                 fabricLib.Image.fromURL(
                   imageUrl,
                   (img) => (img ? resolve(img) : reject(new Error('Failed to load image'))),
                   { crossOrigin: 'anonymous' }
                 );
               } else {
                 reject(new Error('fabric.Image.fromURL is not available'));
               }
             });
           } catch (err) {
             loadError = err;
             console.warn('[DEBUG] Failed with crossOrigin: anonymous, retrying with crossOrigin: null', err);
             // Try with crossOrigin: null (sometimes needed for some CDNs)
             try {
               fabricImage = await new Promise((resolve, reject) => {
                 fabricLib.Image.fromURL(
                   imageUrl,
                   (img) => (img ? resolve(img) : reject(new Error('Failed to load image with crossOrigin null'))),
                   { crossOrigin: null }
                 );
               });
             } catch (err2) {
               loadError = err2;
               console.error('[FATAL] Failed to load image with both crossOrigin settings:', err2);
               // Fallback: try to load a known-good Unsplash image before fallback rect
               const fallbackImageUrl = "https://images.unsplash.com/photo-1506744038136-46273834b3fb";
               try {
                 console.warn('[FALLBACK] Attempting to load Unsplash fallback image:', fallbackImageUrl);
                 fabricImage = await new Promise((resolve, reject) => {
                   fabricLib.Image.fromURL(
                     fallbackImageUrl,
                     (img) => (img ? resolve(img) : reject(new Error('Failed to load Unsplash fallback image'))),
                     { crossOrigin: 'anonymous' }
                   );
                 });
               } catch (fallbackErr) {
                 console.error('[FATAL] Failed to load Unsplash fallback image:', fallbackErr);
                 // Show a colored rect so canvas is never empty
                 fabricImage = new fabricLib.Rect({
                   left: project.width / 2,
                   top: project.height / 2,
                   originX: 'center',
                   originY: 'center',
                   width: project.width * 0.7,
                   height: project.height * 0.7,
                   fill: '#e57373',
                   stroke: '#b71c1c',
                   strokeWidth: 8,
                   selectable: false,
                   evented: false,
                 });
                 // Show error overlay
                 setTimeout(() => {
                   alert('Could not load image. Please check your image URL or try re-uploading.');
                 }, 500);
               }
             }
           }
           // Always ensure setIsLoading(false) is called
           if (!fabricImage) {
             setIsLoading(false);
             throw loadError || new Error('Unknown error loading image');
           }
           if (fabricImage.type === 'image') {
             fabricImage.set({
               left: project.width / 2,
               top: project.height / 2,
               originX: "center",
               originY: "center",
               scaleX: Math.max(0.3, Math.min(project.width / fabricImage.width, project.height / fabricImage.height)),
               scaleY: Math.max(0.3, Math.min(project.width / fabricImage.width, project.height / fabricImage.height)),
               selectable: true,
               evented: true,
             });

             canvas.add(fabricImage);
             canvas.centerObject(fabricImage);
           } else {
             canvas.add(fabricImage);
           }
           // Always force a render
           canvas.requestRenderAll();
           setCanvasEditor(canvas);
           setIsLoading(false);
           
           if (fabricImage.type === 'image') {
             console.log("Image loaded successfully:", {
               originalSize: `${fabricImage.width} x ${fabricImage.height}`,
               scaledSize: `${fabricImage.width * Math.max(0.3, Math.min(project.width / fabricImage.width, project.height / fabricImage.height))} x ${fabricImage.height * Math.max(0.3, Math.min(project.width / fabricImage.width, project.height / fabricImage.height))}`,
               canvasSize: `${project.width} x ${project.height}`
             });
           } else {
             console.log('[FALLBACK] Rendered fallback rect.');
           }
        } catch (error) {
          console.error("Error loading project image:", error);
        }
      }

      }

      if (!(cancelled || fabricInstanceRef.current !== canvas)) {
        try { canvas.calcOffset(); } catch (_) {}
        canvas.requestRenderAll();
        setCanvasEditor(canvas);
        initializedRef.current = true;
      }

      setTimeout(() => {
        if (!(cancelled || fabricInstanceRef.current !== canvas)) {
          window.dispatchEvent(new Event("resize"));
        }
      }, 500);

      setIsLoading(false);
    }

    initializeCanvas();

    return () => {
      cancelled = true;
      if (fabricInstanceRef.current) {
        try { fabricInstanceRef.current.dispose(); } catch (_) {}
        fabricInstanceRef.current = null;
      }
      initializedRef.current = false;
      setCanvasEditor(null);
    };
  }, [project && project._id]);

  const saveCanvasState = async () => {
    if (!canvasEditor || !project) return;

    try {
      const canvasJSON = canvasEditor.toJSON();
      await updateProject({
        projectId: project._id,
        canvasState: canvasJSON,
      });
    } catch (error) {
      console.error("Error saving canvas state:", error);
    }
  };

  useEffect(() => {
    if (!canvasEditor) return;
    let saveTimeout;

    const handleCanvasChange = () => {
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        saveCanvasState();
      }, 2000);
    };

    canvasEditor.on("object:modified", handleCanvasChange);
    canvasEditor.on("object:added", handleCanvasChange);
    canvasEditor.on("object:removed", handleCanvasChange);

    return () => {
      clearTimeout(saveTimeout);
      canvasEditor.off("object:modified", handleCanvasChange);
      canvasEditor.off("object:added", handleCanvasChange);
      canvasEditor.off("object:removed", handleCanvasChange);
    };
  }, [canvasEditor]);

  useEffect(() => {
    if (!canvasEditor) return;

    switch (activeTool) {
      case "crop":
        canvasEditor.defaultCursor = "crosshair";
        canvasEditor.hoverCursor = "crosshair";
        break;
      default:
        canvasEditor.defaultCursor = "default";
        canvasEditor.hoverCursor = "move";
    }
  }, [canvasEditor, activeTool]);

  useEffect(() => {
    const handleResize = () => {
      if (!canvasEditor || !project) return;

      const newScale = calculateViewportScale();
      canvasEditor.setDimensions(
        {
          width: project.width * newScale,
          height: project.height * newScale,
        },
        { cssOnly: true }
      );
      canvasEditor.setZoom(newScale);
      try { canvasEditor.calcOffset(); } catch (_) {}
      canvasEditor.requestRenderAll();
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [canvasEditor, project]);

  // Handle automatic tab switching when text is selected
  useEffect(() => {
    if (!canvasEditor || !onToolChange) return;

    const handleSelection = (e) => {
      const selectedObject = e.selected?.[0];
      if (selectedObject && selectedObject.type === "i-text") {
        onToolChange("text");
      }
    };

    canvasEditor.on("selection:created", handleSelection);
    canvasEditor.on("selection:updated", handleSelection);

    return () => {
      canvasEditor.off("selection:created", handleSelection);
      canvasEditor.off("selection:updated", handleSelection);
    };
  }, [canvasEditor, onToolChange]);

  useEffect(() => {
    if (!canvasEditor) return;
    switch (activeTool) {
      case "crop":
        canvasEditor.defaultCursor = "crosshair";
        canvasEditor.hoverCursor = "crosshair";
        break;
      default:
        canvasEditor.defaultCursor = "default";
        canvasEditor.hoverCursor = "move";
    }
  }, [canvasEditor, activeTool]);
  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center bg-secondary w-full h-full overflow-auto p-6"
    >
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(45deg, #64748b 25%, transparent 25%),
            linear-gradient(-45deg, #64748b 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #64748b 75%),
            linear-gradient(-45deg, transparent 75%, #64748b 75%)`,
          backgroundSize: "10px 10px",
          backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0px",
        }}
      />

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-800/80 z-10">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
            <p className="text-white/70 text-sm">Loading canvas...</p>
          </div>
        </div>
      )}

      <div className="px-5">
        <canvas key={project?._id} id="canvas" className="border shadow-lg rounded" ref={canvasRef} />
      </div>
    </div>
  );
}

export default CanvasEditor;