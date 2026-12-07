import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Loader from "./Loader";

const ProtectedRoute = () => {
  const { user, loading } = useAuth();

  if (loading) return <Loader />;

  return user ? <Outlet /> : <Navigate to="/login" replace />;
};

export default ProtectedRoute;