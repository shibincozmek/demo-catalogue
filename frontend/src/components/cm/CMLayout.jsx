import React from "react";
import { Navigate, Outlet } from "react-router-dom";

const CMLayout = () => {
  const token = localStorage.getItem("cm_token");

  if (!token) {
    return <Navigate to="/cm/login" replace />;
  }

  return <Outlet />;
};

export default CMLayout;