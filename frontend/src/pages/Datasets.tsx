
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import DatasetHeader from "../components/datasets/DatasetHeader";
import DatasetFilters, {
  type DatasetFiltersState,
} from "../components/datasets/DatasetFilters";
import DatasetGrid from "../components/datasets/DatasetGrid";
import UploadDatasetModal, {
  type DatasetFormData,
} from "../components/datasets/UploadDatasetModal";
import DatasetDetails from "../components/datasets/DatasetDetails";

import type { ResearchDataset } from "../components/datasets/DatasetCard";
import {
  datasetAPI,
  projectAPI,
} from "../services/api";

const initialFilters: DatasetFiltersState = {
  search: "",
  category: "All Categories",
  fileType: "All Types",
  access: "All Access",
  sort: "Newest",
  view: "grid",
};

function getSizeInBytes(size: string): number {
  const value = Number.parseFloat(size);

  if (!Number.isFinite(value)) return 0;

  const upperSize = size.toUpperCase();

  if (upperSize.includes("GB")) return value * 1024 * 1024 * 1024;
  if (upperSize.includes("KB")) return value * 1024;

  return value * 1024 * 1024;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function getExtension(filename: string): string {
  const extension = filename.split(".").pop() || "FILE";
  return extension.toUpperCase();
}

function mapDataset(response: any, projectName: string): ResearchDataset {
  const uploadedAt = response.uploadedAt ? new Date(response.uploadedAt) : new Date();
  const uploader = response.uploadedBy;
  return {
    id: String(response.id ?? response._id),
    name: response.name || "Untitled dataset",
    description: response.description || "",
    // These fields are not stored by the current dataset backend.
    category: "Other",
    fileType: getExtension(response.name || "FILE"),
    fileSize: formatFileSize(Number(response.size || 0)),
    records: 0,
    columns: 0,
    author: typeof uploader === "string" ? "Project member" : uploader?.name || "Project member",
    uploadDate: uploadedAt.toLocaleString(),
    project: projectName,
    downloads: 0,
    // Datasets are available to authorized project members; access levels
    // such as Public/Private are not part of the current backend model.
    access: "Shared",
  };
}

function Datasets() {
  const [datasets, setDatasets] = useState<ResearchDataset[]>([]);
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const projectNames = projects.map((project) => project.name);
  const [filters, setFilters] =
    useState<DatasetFiltersState>(initialFilters);

  const [selectedDataset, setSelectedDataset] =
    useState<ResearchDataset | null>(null);

  const [editingDataset, setEditingDataset] =
    useState<ResearchDataset | null>(null);

  const [showUploadModal, setShowUploadModal] = useState(false);

  // Load projects first, then fetch datasets for each accessible project.
  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const projectResponse = await projectAPI.getAll();
        const availableProjects = projectResponse.map((project) => ({
          id: String(project.id ?? project._id),
          name: project.title || project.name || "Untitled project",
        })).filter((project) => project.id);

        if (!active) return;
        setProjects(availableProjects);

        const datasetGroups = await Promise.all(
          availableProjects.map(async (project) => {
            try {
              const files = await datasetAPI.getAll(project.id);
              return files.map((file) => mapDataset(file, project.name));
            } catch (error) {
              // A project may be inaccessible or have no datasets. Keep other projects loading.
              console.warn(`Could not load datasets for ${project.name}:`, error);
              return [];
            }
          })
        );

        if (active) setDatasets(datasetGroups.flat());
      } catch (error) {
        if (active) {
          toast.error(error instanceof Error ? error.message : "Failed to load projects and datasets.");
        }
      }
    };

    loadData();
    return () => { active = false; };
  }, []);

  // Search, filter and sort datasets.
  const filteredDatasets = useMemo(() => {
    let result = [...datasets];

    const search = filters.search.trim().toLowerCase();

    if (search) {
      result = result.filter((dataset) =>
        [
          dataset.name,
          dataset.description,
          dataset.category,
          dataset.fileType,
          dataset.author,
          dataset.project,
          dataset.access,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search)
      );
    }

    if (
      filters.category !== "All Categories" &&
      filters.category
    ) {
      result = result.filter(
        (dataset) => dataset.category === filters.category
      );
    }

    if (filters.fileType !== "All Types" && filters.fileType) {
      result = result.filter(
        (dataset) =>
          dataset.fileType.toUpperCase() ===
          filters.fileType.toUpperCase()
      );
    }

    if (filters.access !== "All Access" && filters.access) {
      result = result.filter(
        (dataset) => dataset.access === filters.access
      );
    }

    switch (filters.sort) {
      case "Newest":
        result.sort(
          (a, b) =>
            new Date(b.uploadDate).getTime() -
            new Date(a.uploadDate).getTime()
        );
        break;

      case "Oldest":
        result.sort(
          (a, b) =>
            new Date(a.uploadDate).getTime() -
            new Date(b.uploadDate).getTime()
        );
        break;

      case "Name A-Z":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;

      case "Name Z-A":
        result.sort((a, b) => b.name.localeCompare(a.name));
        break;

      case "Largest First":
        result.sort(
          (a, b) =>
            getSizeInBytes(b.fileSize) -
            getSizeInBytes(a.fileSize)
        );
        break;

      case "Smallest First":
        result.sort(
          (a, b) =>
            getSizeInBytes(a.fileSize) -
            getSizeInBytes(b.fileSize)
        );
        break;
    }

    return result;
  }, [datasets, filters]);

  // Dataset statistics.
  const sharedDatasets = datasets.filter(
    (dataset) => dataset.access !== "Private"
  ).length;

  const totalRecords = datasets.reduce(
    (total, dataset) => total + dataset.records,
    0
  );

  const storageUsed =
    datasets.reduce(
      (total, dataset) => total + getSizeInBytes(dataset.fileSize),
      0
    ) /
    (1024 * 1024 * 1024);

  // Upload a dataset to the selected project. The backend does not support editing.
  const handleUpload = async (data: DatasetFormData) => {
    if (!data.file) {
      toast.error("Please select a dataset file.");
      return;
    }

    const project = projects.find((item) => item.name === data.project);
    if (!project) {
      toast.error("Please select a valid project before uploading.");
      return;
    }

    try {
      const response: any = await datasetAPI.upload(
        { description: data.description },
        data.file,
        project.id
      );
      const uploaded = response?.dataset ?? response;
      const newDataset = mapDataset(uploaded, project.name);

      setDatasets((previous) => [newDataset, ...previous]);
      setShowUploadModal(false);
      toast.success("Dataset uploaded successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to upload dataset.");
    }
  };

  // Delete a dataset.
  const handleDelete = async (dataset: ResearchDataset) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${dataset.name}"?`
    );

    if (!confirmed) return;

    try {
      await datasetAPI.delete(String(dataset.id));

      setDatasets((previous) =>
        previous.filter((item) => item.id !== dataset.id)
      );

      if (selectedDataset?.id === dataset.id) {
        setSelectedDataset(null);
      }

      if (editingDataset?.id === dataset.id) {
        setEditingDataset(null);
      }

      toast.success("Dataset deleted successfully!");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete dataset."
      );
    }
  };

  // Download a dataset from the backend.
  const handleDownload = async (dataset: ResearchDataset) => {
    try {
      const blob = await datasetAPI.download(String(dataset.id));
      const url = URL.createObjectURL(blob);

      const link = window.document.createElement("a");
      link.href = url;
      link.download = dataset.name;

      window.document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);

      toast.success("Dataset download started!");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to download dataset."
      );
    }
  };

  // The current backend does not expose dataset editing or access controls.
  const handleShare = (_dataset: ResearchDataset) => {
    toast.info("Dataset access is controlled by project membership in the backend.");
  };

  const openEditModal = (_dataset: ResearchDataset) => {
    toast.info("Dataset metadata editing is not supported by the current backend.");
  };

  const openUploadModal = () => {
    setEditingDataset(null);
    setShowUploadModal(true);
  };

  return (
    <div className="space-y-7 p-5 md:p-8">
      {selectedDataset ? (
        <DatasetDetails
          dataset={
            datasets.find(
              (dataset) => dataset.id === selectedDataset.id
            ) ?? selectedDataset
          }
          onBack={() => setSelectedDataset(null)}
          onEdit={openEditModal}
          onDownload={handleDownload}
          onShare={handleShare}
        />
      ) : (
        <>
          <DatasetHeader
            totalDatasets={datasets.length}
            sharedDatasets={sharedDatasets}
            totalRecords={totalRecords}
            storageUsed={storageUsed}
            storageLimit={10}
            onUpload={openUploadModal}
          />

          <DatasetFilters
            filters={filters}
            onFiltersChange={setFilters}
          />

          <DatasetGrid
            datasets={filteredDatasets}
            view={filters.view}
            onView={setSelectedDataset}
            onEdit={openEditModal}
            onDelete={handleDelete}
            onDownload={handleDownload}
            onShare={handleShare}
            onUpload={openUploadModal}
          />
        </>
      )}

      {showUploadModal && (
        <UploadDatasetModal
          onClose={() => setShowUploadModal(false)}
          onUpload={handleUpload}
          projects={projectNames}
        />
      )}

    </div>
  );
}

export default Datasets;
