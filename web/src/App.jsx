import { Navigate, Route, Routes } from "react-router-dom";
import { getToken } from "./api.js";
import Layout from "./components/Layout.jsx";
import Login from "./pages/Login.jsx";
import Home from "./pages/Home.jsx";
import Athletes from "./pages/Athletes.jsx";
import Message from "./pages/Message.jsx";
import AthleteDetail from "./pages/AthleteDetail.jsx";
import Profile from "./pages/Profile.jsx";

function Protected({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Home />} />
        <Route path="athletes" element={<Athletes />} />
        <Route path="message" element={<Message />} />
        <Route path="profile" element={<Profile />} />
        <Route path="athletes/:id" element={<AthleteDetail />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
