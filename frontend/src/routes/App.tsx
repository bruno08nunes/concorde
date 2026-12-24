import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/sidebar/Sidebar";
import { Toaster } from "sonner";
import { useSocket } from "../hooks/useSocket";
import CallModal from "../components/call/CallModal";
import { useEffect, useState } from "react";
import IconButton from "../components/IconButton";
import { ArrowLeftCircle, Bell, Settings } from "lucide-react";
import IconLink from "../components/IconLink";

function App() {
    useSocket();
    const [isSidebarActiveInSmallScreen, setIsSidebarActiveInSmallScreen] = useState(false);
    const location = useLocation();

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsSidebarActiveInSmallScreen(false);
    }, [location.pathname]);

    return (
        <div className="flex sm:flex-row flex-col p-3 h-svh gap-6 text-white">
            <div className="bg-slate-800 rounded-lg sm:hidden flex justify-between p-1">
                <IconButton onClick={() => setIsSidebarActiveInSmallScreen(true)}>
                    <ArrowLeftCircle />
                </IconButton>
                <div className="flex gap-1">
                    <IconLink to="/notificacoes">
                        <Bell />
                    </IconLink>
                    <IconLink to="/configuracoes">
                        <Settings />
                    </IconLink>
                </div>
            </div>
            <Sidebar isActive={isSidebarActiveInSmallScreen} setIsActive={setIsSidebarActiveInSmallScreen} />
            <section className="flex-1 bg-slate-800 flex flex-col rounded-lg">
                <Outlet />
            </section>
            <Toaster />
            <CallModal />
        </div>
    );
}

export default App;
