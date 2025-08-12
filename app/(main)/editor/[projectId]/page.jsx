"use client";
import { useParams } from 'next/navigation';
import React, { useState } from "react";
import {CanvasContext} from "@/context/context";
import { useConvexQuery } from "@/hooks/use-convex-query";
import { api } from "@/convex/_generated/api";
import { Loader2 } from "lucide-react";
import { RingLoader } from "react-spinners";
import CanvasEditor from "./_components/canvas";
import EditorTopBar from "./_components/editor-topbar";
import EditorSidebar from "./_components/editor-sidebar";
const Editor = () => {
  const params = useParams();
  const { projectId } = useParams();
  const [canvasEditor, setCanvasEditor] = useState(null);
  const [processingMessage, setProcessingMessage] = useState(null);
  const [activeTool, setActiveTool] = useState("resize");

  const {
    data: project,
    isLoading,
    error,
  } = useConvexQuery(api.projects.getProject, { projectId });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
          <p className="text-white/70">Loading...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">
            Project Not Found
          </h1>
          <p className="text-white/70">
            The project you're looking for doesn't exist or you don't have
            access to it.{error?.message}
          </p>
        </div>
      </div>
    );
  }

  return (
    <CanvasContext.Provider 
      value={{ 
        canvasEditor, 
        setCanvasEditor, 
        activeTool, 
        onToolChange: setActiveTool,
        processingMessage,
        setProcessingMessage 
      }}
    >
      <>
        <div className="lg:hidden min-h-screen bg-black flex items-center justify-center p-6">
          <div className="text-center max-w-md">
            <div className="h-20 w-20 mx-auto mb-6 text-green-400 animate-bounce" aria-hidden>📵</div>
            <h1 className="text-3xl font-extrabold text-white mb-4 animate-fadeIn">
              Bro… seriously? 📱
            </h1>
            <p className="text-white/80 text-lg mb-3 animate-slideUp">
              This is a desktop app.  
              You're out here running it on a pocket calculator 😏
            </p>
            <p className="text-white/50 text-sm animate-slideUp animation-delay-300">
              Step 1: Get a big screen  
              Step 2: Touch grass 🌱
            </p>
          </div>
        </div>

        <style jsx>{`
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes slideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-fadeIn {
            animation: fadeIn 0.6s ease-out forwards;
          }
          .animate-slideUp {
            animation: slideUp 0.6s ease-out forwards;
          }
          .animation-delay-300 {
            animation-delay: 0.3s;
          }
        `}</style>

        <div className="hidden lg:block min-h-screen bg-slate-900">
          <div className="flex flex-col h-screen">
            {processingMessage && (
              <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center">
                <div className="rounded-lg p-6 flex flex-col items-center gap-4">
                  <RingLoader color="#fff" />
                  <div className="text-center">
                    <p className="text-white font-medium">{processingMessage}</p>
                    <p className="text-white/70 text-sm mt-1">
                      Please wait, do not switch tabs or navigate away
                    </p>
                  </div>
                </div>
              </div>
            )}
            {/* Top bar */}
            <div className="shrink-0 border-b border-white/10 bg-slate-900/80 backdrop-blur px-4 py-2">
              <EditorTopBar project={project} />
            </div>
            {/* Main content */}
            <div className="flex-1 overflow-hidden flex">
              {/* Sidebar */}
              <aside className="w-64 shrink-0 border-r border-white/10 bg-slate-900/60 overflow-y-auto">
                <EditorSidebar project={project} />
              </aside>
              {/* Canvas area */}
              <div className="flex-1 overflow-hidden bg-slate-800">
                <CanvasEditor project={project} />
              </div>
            </div>
          </div>
        </div>
      </>
    </CanvasContext.Provider>
  );
};

export default Editor;

