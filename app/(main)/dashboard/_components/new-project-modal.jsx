
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { usePlanAccess } from "@/hooks/use-plan-access";
import { useConvexMutation, useConvexQuery } from "@/hooks/use-convex-query";
import { api } from "@/convex/_generated/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Upload, Crown, X, Image as ImageIcon, Loader2, Zap, CheckCircle2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { useDropzone } from "react-dropzone";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { PricingTable } from "@clerk/nextjs";
import { useUser } from "@clerk/nextjs";

const NewProjectModal = ({ isOpen, onClose }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [projectTitle, setProjectTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const router = useRouter();
  const { user } = useUser();
    const handleClose= () => {
      setSelectedFile(null);
      setPreviewUrl(null);
      setProjectTitle("");
      setIsUploading(false);
    onClose();
    };
    const {isFree,canCreateProject}= usePlanAccess();
    const { data: projects } = useConvexQuery(api.projects.getUserProjects);
const {mutate: createProject} = useConvexMutation(api.projects.create);

    const currentProjectCount = projects?.length || 0;
    const canCreate = canCreateProject(currentProjectCount);


const onDrop=(acceptedFiles) =>{
  const file = acceptedFiles[0];
  if(file){
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
     // Auto-generate title from filename
     const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
     setProjectTitle(nameWithoutExt || "Untitled Project");
  }
};
    const { getRootProps, getInputProps, isDragActive} = useDropzone({
      onDrop,
      accept: {
        "image/*": [".png", ".jpg", ".jpeg", ".webp", ".gif"],
      },
      maxFiles: 1,
      maxSize: 20 * 1024 * 1024, // 20MB limit
    });

    const handleCreateProject = async () => {
      // Check project limits first
      const userProjectCount = projects?.length || 0;
      if (isFree && userProjectCount >= 4) {
        setShowUpgradeModal(true);
        return;
      }

      if (!selectedFile || !projectTitle.trim()) {
        toast.error("Please select an image and enter a project title");
        return;
      }
      
      // Check project limits again right before creation as a safeguard
      if (isFree && (projects?.length || 0) >= 4) {
        setShowUpgradeModal(true);
        toast.error("Free plan limited to 4 projects. Upgrade to Pro for unlimited projects.");
        return;
      }

      setIsUploading(true);

      // Try to sync subscription plan before enforcing limits
      try {
        const { has } = require("@clerk/nextjs").useAuth?.() || {};
        // If Clerk is available client-side, determine plan and ping server
        let plan = "free";
        if (has && has({ plan: "pro" })) plan = "pro";
        // Fire-and-forget sync; ignore errors
        fetch("/api/convex/sync-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan }),
        }).catch(() => {});
      } catch (_) {}
      
      try {
        // Upload to ImageKit via our API route
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("fileName", selectedFile.name);
        const uploadResponse = await fetch("/api/imagekit/upload", {
          method: "POST",
          body: formData,
        });
        
        if (!uploadResponse.ok) {
          throw new Error("Failed to upload image to ImageKit");
        }
        
        const uploadData = await uploadResponse.json();

if (!uploadData.success) {
  throw new Error(uploadData.error || "Failed to upload image");
}
// Get current timestamp
const now = Date.now();

// Only include fields that are defined in the Convex schema
const projectData = {
  // Required fields
  title: projectTitle.trim(),
  width: uploadData.width || 800,
  height: uploadData.height || 600,
  
  // Optional fields with values
  originalImageUrl: uploadData.url,
  currentImageUrl: uploadData.url,
  thumbnailUrl: uploadData.thumbnailUrl || uploadData.url,
  fileId: uploadData.fileId, // Store the ImageKit fileId
  
  // Canvas state (optional)
  canvasState: {}
};

// Note: The following fields are handled by the Convex backend:
// - userId (from auth context)
// - createdAt
// - updatedAt

// Create the project with only the allowed fields
const projectId = await createProject(projectData);

toast.success("Project created successfully!");
     // Navigate to editor
     router.push(`/editor/${projectId}`);
      } catch(error) {
        console.error("Error creating project:", error);
        if (error.message.includes('Free plan limited to 4 projects')) {
          toast.error("Free plan limited to 4 projects. Please upgrade to Pro to create more projects.", {
            action: {
              label: 'Upgrade',
              onClick: () => setShowUpgradeModal(true)
            }
          });
        } else {
          toast.error(
            error.message || "Failed to create project. Please try again."
          );
        }
      } finally {
        setIsUploading(false);
      }

    };
    



    return (
      <>
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-white">Create New Project</DialogTitle>
                    {isFree && (
                  <Badge
                    variant="secondary"
                    className="bg-slate-700 text-white/70"
                  >
                    {currentProjectCount}/4 projects
                  </Badge>
                )}
                </DialogHeader>

                   {/* Project Limit Warning for Free Users */}
               <div className="space-y-6">
               {isFree && currentProjectCount >= 2 && (
               <Alert className="bg-amber-500/10 border-amber-500/20" >
  <Crown className="h-5 w-5 text-amber-400"/>

  <AlertDescription className="text-amber-300/80">
  <div className="font-semibold text-amber-400 mb-1">
                    {currentProjectCount === 2
                      ? "Last Free Project"
                      : "Project Limit Reached"}
                  </div>
                  {currentProjectCount === 2
                    ? "This will be your last free project. Upgrade to Pixxel Pro for unlimited projects."
                    : "Free plan is limited to 3 projects. Upgrade to Pixxel Pro to create more projects."}
  </AlertDescription>
</Alert>
)}


{/* Upload Area*/}
{!selectedFile ? (
             
    <div {...getRootProps()}
    className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
      isDragActive
        ? "border-cyan-400 bg-cyan-400/5"
        : "border-white/20 hover:border-white/40"
    } ${!canCreate ? "opacity-50 pointer-events-none" : ""}`}
    >
      <input {...getInputProps()} />
      <Upload className="h-12 w-12 text-white/50 mx-auto mb-4" />
      <h3 className="text-xl font-semibold text-white mb-2">
                  {isDragActive ? "Drop your image here" : "Upload an Image"}
                </h3>
                <p className="text-white/70 mb-4">
                  {canCreate
                    ? "Drag and drop your image, or click to browse"
                    : "Upgrade to Pro to create more projects"}
                </p>
                <p className="text-sm text-white/50">
                  Supports PNG, JPG, WEBP up to 20MB
                </p>
    </div>
) :(
  <div className='className="space-y-6"'>

{/* Image Preview */}
<div className="relative">
<img
   src={previewUrl}
  alt="Preview"
 className="w-full h-64 object-cover rounded-xl border border-white/10"
 />
  <Button
   variant="ghost"
     size="icon"
     onClick={() => {
   setSelectedFile(null);
  setPreviewUrl(null);
  setProjectTitle("");
    }}
  className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white"
  >
     <X className="h-4 w-4" />
    </Button>
</div>

 {/* Project Title Input */}
 <div className="space-y-2">
     <Label htmlFor="project-title" className="text-white">
     Project Title
     </Label>
    <Input
  id="project-title"
      type="text"
  value={projectTitle}
      onChange={(e) => setProjectTitle(e.target.value)}
  placeholder="Enter project name..."
    className="bg-slate-700 border-white/20 text-white placeholder-white/50 focus:border-cyan-400 focus:ring-cyan-400"
        />
  </div>

   {/* File Details */}
   <div className="bg-slate-700/50 rounded-lg p-4">
       <div className="flex items-center gap-3">
        <ImageIcon className="h-5 w-5 text-cyan-400" />
        <div>
      <p className="text-white font-medium">
        {selectedFile.name}
        </p>
          <p className="text-white/70 text-sm">
      {(selectedFile.size / 1024 / 1024).toFixed(2)}MB
            </p>
        </div>
    </div>
     </div>

  </div>
)}
                </div> 
                <DialogFooter  className="gap-3">
                <Button
              variant="ghost"
              onClick={handleClose}
              disabled={isUploading}
              className="text-white/70 hover:text-white"
            >
              Cancel
            </Button>

            <Button
              onClick={handleCreateProject}
              disabled={!selectedFile || !projectTitle.trim() || isUploading}
              variant="primary"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Project"
              )}
            </Button>

                </DialogFooter>
            </DialogContent>
        </Dialog>
    <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
      <DialogContent className="sm:max-w-4xl bg-slate-800 border-white/10 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Crown className="h-6 w-6 text-yellow-500" />
            <DialogTitle className="text-2xl font-bold text-white">
              Project Limit Reached
            </DialogTitle>
          </div>
        </DialogHeader>
        <div className="space-y-6">
          <Alert className="bg-amber-500/10 border-amber-500/20">
            <Zap className="h-5 w-5 text-amber-400" />
            <AlertDescription className="text-amber-300/80">
              <div className="font-semibold text-amber-400 mb-1">
                Project Limit Reached - Pro Feature
              </div>
              Your free plan is limited to 4 projects. Upgrade to Pro to create unlimited projects and unlock all premium features.
            </AlertDescription>
          </Alert>
          
          <div className="bg-slate-700/50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-white mb-4">Pro Plan Features</h3>
            <ul className="space-y-3 text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-400" />
                Unlimited Projects
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-400" />
                Access to all AI editing tools
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-400" />
                Priority support
              </li>
            </ul>
          </div>

          <PricingTable
            checkoutProps={{
              appearance: {
                elements: {
                  drawerRoot: {
                    zIndex: 20000,
                  },
                },
              },
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
</>
    );
};

export default NewProjectModal;

