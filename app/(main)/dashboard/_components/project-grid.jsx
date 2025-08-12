"use client";
import ProjectCard from "./project-card";
import React, { useState, useEffect } from 'react'
import { useRouter } from "next/navigation";

const ProjectGrid = ({ projects: initialProjects, onProjectsChange }) => {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects || []);

  // Update projects when initialProjects changes
  useEffect(() => {
    setProjects(initialProjects || []);
  }, [initialProjects]);

  const handleEditProject = (projectId) => {
    router.push(`/editor/${projectId}`);
  };

  const handleDeleteProject = (deletedProjectId) => {
    const updatedProjects = projects.filter(project => project._id !== deletedProjectId);
    setProjects(updatedProjects);
    
    // Notify parent component about the change
    if (onProjectsChange) {
      onProjectsChange(updatedProjects);
    }
  };
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {projects.map((project) => (
        <ProjectCard
          key={project._id}
          project={project}
          onEdit={() => handleEditProject(project._id)}
          onDelete={() => handleDeleteProject(project._id)}
        />
      ))}
    </div>
  );
};

export default ProjectGrid;