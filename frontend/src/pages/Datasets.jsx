import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import DatasetHeader from "../components/datasets/DatasetHeader";
import DatasetFilters from "../components/datasets/DatasetFilters";
import DatasetGrid from "../components/datasets/DatasetGrid";
import UploadDatasetModal from "../components/datasets/UploadDatasetModal";
import DatasetDetails from "../components/datasets/DatasetDetails";
import { datasetAPI, projectAPI, } from "../services/api.js";
const initialFilters = {
    search: "",
    fileType: "All Types",
    sort: "Newest",
    view: "grid",
};
function getSizeInBytes(size) {
    const value = Number.parseFloat(size);
    if (!Number.isFinite(value))
        return 0;
    const upperSize = size.toUpperCase();
    if (upperSize.includes("GB"))
        return value * 1024 * 1024 * 1024;
    if (upperSize.includes("KB"))
        return value * 1024;
    return value * 1024 * 1024;
}
function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0)
        return "Not available";
    if (bytes === 0)
        return "0 bytes";
    if (bytes >= 1024 * 1024 * 1024)
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    if (bytes >= 1024 * 1024)
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / 1024).toFixed(1)} KB`;
}
function getExtension(filename) {
    const extension = filename.split(".").pop() || "FILE";
    return extension.toUpperCase();
}
function mapDataset(response, projectName) {
    const uploadedAt = response.uploadedAt || response.createdAt;
    const parsedUploadDate = uploadedAt ? new Date(uploadedAt) : null;
    const uploader = response.uploadedBy;
    const originalName = response.originalFileName || response.name || "";
    const parsedSize = Number(response.size);
    const size = Number.isFinite(parsedSize) && parsedSize >= 0 ? parsedSize : null;
    return {
        id: String(response.id ?? response._id ?? ""),
        name: originalName || "Unnamed file",
        description: response.description || "",
        fileType: getExtension(originalName || "FILE"),
        fileSize: size === null ? "Not available" : formatFileSize(size),
        size,
        uploadedBy: typeof uploader === "object" ? uploader?.name || "" : "",
        uploadDate: parsedUploadDate && Number.isFinite(parsedUploadDate.getTime())
            ? parsedUploadDate.toLocaleString()
            : "",
        project: projectName,
    };
}
function Datasets() {
    const [datasets, setDatasets] = useState([]);
    const [projects, setProjects] = useState([]);
    const projectOptions = projects.map(({ id, name }) => ({ id, name }));
    const [filters, setFilters] = useState(initialFilters);
    const [selectedDataset, setSelectedDataset] = useState(null);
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
                if (!active)
                    return;
                setProjects(availableProjects);
                const datasetGroups = await Promise.all(availableProjects.map(async (project) => {
                    try {
                        const files = await datasetAPI.getAll(project.id);
                        return files.map((file) => mapDataset(file, project.name)).filter((dataset) => dataset.id);
                    }
                    catch (error) {
                        // A project may be inaccessible or have no datasets. Keep other projects loading.
                        console.warn(`Could not load datasets for ${project.name}:`, error);
                        return [];
                    }
                }));
                if (active)
                    setDatasets(datasetGroups.flat());
            }
            catch (error) {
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
            result = result.filter((dataset) => [
                dataset.name,
                dataset.description,
                dataset.fileType,
                dataset.project,
                dataset.uploadedBy,
            ]
                .join(" ")
                .toLowerCase()
                .includes(search));
        }
        if (filters.fileType !== "All Types" && filters.fileType) {
            result = result.filter((dataset) => dataset.fileType.toUpperCase() ===
                filters.fileType.toUpperCase());
        }
        switch (filters.sort) {
            case "Newest":
                result.sort((a, b) => new Date(b.uploadDate).getTime() -
                    new Date(a.uploadDate).getTime());
                break;
            case "Oldest":
                result.sort((a, b) => new Date(a.uploadDate).getTime() -
                    new Date(b.uploadDate).getTime());
                break;
            case "Name A-Z":
                result.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case "Name Z-A":
                result.sort((a, b) => b.name.localeCompare(a.name));
                break;
            case "Largest First":
                result.sort((a, b) => getSizeInBytes(b.fileSize) -
                    getSizeInBytes(a.fileSize));
                break;
            case "Smallest First":
                result.sort((a, b) => getSizeInBytes(a.fileSize) -
                    getSizeInBytes(b.fileSize));
                break;
        }
        return result;
    }, [datasets, filters]);
    const storageUsed = datasets.reduce((total, dataset) => total + (dataset.size || 0), 0) /
        (1024 * 1024 * 1024);
    // Upload a dataset to the selected project. The backend does not support editing.
    const handleUpload = async (data) => {
        if (!data.file) {
            toast.error("Please select a dataset file.");
            return;
        }
        const project = projects.find((item) => item.id === data.project);
        if (!project) {
            toast.error("Please select a valid project before uploading.");
            return;
        }
        try {
            const response = await datasetAPI.upload({ description: data.description }, data.file, project.id);
            const uploaded = response?.dataset ?? response;
            const newDataset = mapDataset(uploaded, project.name);
            setDatasets((previous) => [newDataset, ...previous]);
            setShowUploadModal(false);
            toast.success("Dataset uploaded successfully!");
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to upload dataset.");
        }
    };
    // Delete a dataset.
    const handleDelete = async (dataset) => {
        const confirmed = window.confirm(`Are you sure you want to delete "${dataset.name}"?`);
        if (!confirmed)
            return;
        try {
            await datasetAPI.delete(String(dataset.id));
            setDatasets((previous) => previous.filter((item) => item.id !== dataset.id));
            if (selectedDataset?.id === dataset.id) {
                setSelectedDataset(null);
            }
            toast.success("Dataset deleted successfully!");
        }
        catch (error) {
            toast.error(error instanceof Error
                ? error.message
                : "Failed to delete dataset.");
        }
    };
    // Download a dataset from the backend.
    const handleDownload = async (dataset) => {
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
        }
        catch (error) {
            toast.error(error instanceof Error
                ? error.message
                : "Failed to download dataset.");
        }
    };
    const openUploadModal = () => {
        setShowUploadModal(true);
    };
    return (<div className="space-y-7 p-5 md:p-8">
      {selectedDataset ? (<DatasetDetails dataset={datasets.find((dataset) => dataset.id === selectedDataset.id) ?? selectedDataset} onBack={() => setSelectedDataset(null)} onDelete={handleDelete} onDownload={handleDownload}/>) : (<>
          <DatasetHeader totalDatasets={datasets.length} storageUsed={storageUsed} onUpload={openUploadModal}/>

          <DatasetFilters filters={filters} onFiltersChange={setFilters}/>

          <DatasetGrid datasets={filteredDatasets} view={filters.view} onView={setSelectedDataset} onDelete={handleDelete} onDownload={handleDownload} onUpload={openUploadModal}/>
        </>)}

      {showUploadModal && (<UploadDatasetModal onClose={() => setShowUploadModal(false)} onUpload={handleUpload} projects={projectOptions}/>)}

    </div>);
}
export default Datasets;
