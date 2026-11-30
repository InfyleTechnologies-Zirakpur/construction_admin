import { Routes, Route, Navigate } from "react-router-dom";

import AdminLayout from "../layout/AdminLayout";
import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import Users from "../pages/Users";
import UserDetails from "../pages/UserDetails";
import Companies from "../pages/Companies";
import CompanyDetails from "../pages/CompanyDetails";
import Contractors from "../pages/Contractors";
import ContractorDetails from "../pages/ContractorDetails";
import Subcontractors from "../pages/Subcontractors";
import SubcontractorDetails from "../pages/SubcontractorDetails";
import Tenders from "../pages/Tenders";
import TenderDetails from "../pages/TenderDetails";
import Projects from "../pages/Projects";
import ProjectDetails from "../pages/ProjectDetails";
import SiteOperations from "../pages/SiteOperations";
import Materials from "../pages/Materials";
import Workers from "../pages/Workers";
import WorkerDetails from "../pages/WorkerDetails";
import Jobs from "../pages/Jobs";
import JobDetails from "../pages/JobDetails";
import Posts from "../pages/Posts";
import PostCreate from "../pages/PostCreate";
import PostDetails from "../pages/PostDetails";
import PostEdit from "../pages/PostEdit";
import Applications from "../pages/Applications";
import ApplicationDetails from "../pages/ApplicationDetails";
import Payments from "../pages/Payments";
import Conversations from "../pages/Conversations";
import Roles from "../pages/Roles";
import UserRoleEdit from "../pages/UserRoleEdit";
import Tools from "../pages/Tools";
import Reports from "../pages/Reports";
import Audit from "../pages/Audit";
import Notifications from "../pages/Notifications";

const isAuthenticated = () => !!localStorage.getItem("adminToken");

function ProtectedRoute({ children }) {
  return isAuthenticated() ? children : <Navigate to="/login" replace />;
}

export default function AdminRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Accounts & Partners */}
        <Route path="/users" element={<Users />} />
        <Route path="/users/:id" element={<UserDetails />} />
        <Route path="/companies" element={<Companies />} />
        <Route path="/companies/:id" element={<CompanyDetails />} />
        <Route path="/contractors" element={<Contractors />} />
        <Route path="/contractors/:id" element={<ContractorDetails />} />
        <Route path="/subcontractors" element={<Subcontractors />} />
        <Route path="/subcontractors/:id" element={<SubcontractorDetails />} />

        {/* Projects & Field Ops */}
        <Route path="/tenders" element={<Tenders />} />
        <Route path="/tenders/:id" element={<TenderDetails />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:id" element={<ProjectDetails />} />
        <Route path="/site-operations" element={<SiteOperations />} />
        <Route path="/materials" element={<Materials />} />

        {/* Workforce & Finance */}
        <Route path="/workers" element={<Workers />} />
        <Route path="/workers/:id" element={<WorkerDetails />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/jobs/:id" element={<JobDetails />} />
        <Route path="/applications" element={<Applications />} />
        <Route path="/applications/:id" element={<ApplicationDetails />} />
        <Route path="/payments" element={<Payments />} />

        {/* Community & Tools */}
        <Route path="/posts" element={<Posts />} />
        <Route path="/posts/create" element={<PostCreate />} />
        <Route path="/posts/:id" element={<PostDetails />} />
        <Route path="/posts/:id/edit" element={<PostEdit />} />
        <Route path="/conversations" element={<Conversations />} />
        <Route path="/tools" element={<Tools />} />

        {/* Roles & RBAC */}
        <Route path="/roles" element={<Roles />} />
        <Route path="/roles/user/:id" element={<UserRoleEdit />} />

        {/* Governance */}
        <Route path="/reports" element={<Reports />} />
        <Route path="/audit" element={<Audit />} />
        <Route path="/notifications" element={<Notifications />} />
      </Route>

      <Route
        path="*"
        element={
          <Navigate to={isAuthenticated() ? "/dashboard" : "/login"} replace />
        }
      />
    </Routes>
  );
}
