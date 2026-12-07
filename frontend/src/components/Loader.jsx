import { LoaderCircle } from "lucide-react";

const Loader = () => {
  return (
    <div className="loader-screen">
      <LoaderCircle size={32} className="loader-icon" />
      <p>Loading ResearchHub...</p>
    </div>
  );
};

export default Loader;