import {QuickLogSessionProvider,QuickLogCaptureRoute} from '@/lib/quick-log-session';
import {LabReportOverlayProvider} from "@/lib/lab-report-overlays";
import { ExperienceProvider, useExperience } from "@/lib/experience";
import { useState, useEffect, lazy, Suspense } from "react";
import { Switch, Route, useLocation, useSearch, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";
import AppNavigation from "@/components/AppNavigation";
import Dashboard from "@/pages/Dashboard";
const ReportManagement = lazy(() => import("@/pages/ReportManagement"));
const Explore = lazy(() => import("@/pages/Explore"));
const FeatureManagement = lazy(() => import('@/pages/FeatureManagement'));
const Progress = lazy(() => import("@/pages/Progress"));
const AthleteWorkspace = lazy(() => import("@/pages/AthleteWorkspace"));
const PlanDay = lazy(() => import("@/pages/PlanDay"));
const LogSupplement = lazy(() => import("@/pages/LogSupplement"));
const WeeklyReview = lazy(() => import("@/components/WeeklyReview"));
const SavedMeals = lazy(() => import("@/components/SavedMeals"));
const BodyMapPreview = lazy(() => import("@/pages/BodyMapPreview"));
const PainMapPreview = () => <BodyMapPreview kind="pain"/>;
const ActivityLog = lazy(() => import("@/pages/ActivityLog"));
const LogMeal = lazy(() => import("@/pages/LogMeal"));
const Upload = lazy(() => import("@/pages/Upload"));
const Profile = lazy(() => import("@/pages/Profile"));
const NutritionHistory = lazy(() => import("@/pages/NutritionHistory"));
const Microbiome = lazy(() => import("@/pages/Microbiome"));
const PrecisionNutrition = lazy(() => import("@/pages/PrecisionNutrition"));
const MealPlanner = lazy(() => import("@/pages/MealPlanner"));
const Demo = lazy(() => import("@/pages/Demo"));
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import NotFound from "@/pages/not-found";

const ScienceCoach = lazy(() => import("@/pages/ScienceCoach"));

function CheckingAccount(){return <main className="auth-page min-h-screen flex items-center justify-center"><p role="status">Checking your account…</p></main>;}
function PublicAuthRoute({component:Component}:{component:typeof Login}){
  const {user,isLoading}=useAuth();
  // Unmount credential drafts while another tab or restored page rechecks identity.
  if(isLoading)return <CheckingAccount/>;
  return user?<Redirect to="/"/>:<Component/>;
}

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();

  if (isLoading) return <CheckingAccount/>;

  if (!user) {
    return <Redirect to="/login" />;
  }

  return <Component key={user.id} {...rest} />;
}

function ProfileWrapper({
  isDarkMode,
  onToggleDarkMode,
}: {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}) {
  return (
    <Profile isDarkMode={isDarkMode} onToggleDarkMode={onToggleDarkMode} />
  );
}

function HomeExperience() { const {mode,loading,hasSettings}=useExperience(); if(loading&&!hasSettings)return <main className="science-page" role="status">Loading your workspace…</main>;return mode==="athlete"?<Redirect to="/athlete"/>:<Dashboard/>; }
function PlannerExperience(){const {mode}=useExperience(),search=useSearch();return mode==="athlete"&&new URLSearchParams(search).get("view")!=="recipes"?<Redirect to="/athlete/fueling"/>:<MealPlanner/>;}
function AppContent() {
  const [location] = useLocation();
  const {mode}=useExperience();
  const { user } = useAuth();
  useEffect(()=>{
    document.documentElement.dataset.experience=mode;
    const icon=document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const touch=document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if(icon)icon.href=`/brand/bloom-icon-${mode}.svg`;
    if(touch)touch.href=`/brand/bloom-icon-${mode}-192.png`;
  },[mode]);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("theme");
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)",
      ).matches;
      return saved === "dark" || (!saved && prefersDark);
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  useEffect(()=>{document.querySelector('meta[name="theme-color"]')?.setAttribute("content", mode === "athlete" ? "#0F1B2E" : isDarkMode ? "#182C24" : "#F7FAF8");},[mode,isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    localStorage.setItem("theme", !isDarkMode ? "dark" : "light");
  };

  useEffect(() => {
    const labels: Record<string, string> = { "/log-supplement":"Log supplement", "/pain-preview":"Pain & discomfort", "/body-map-preview":"Explore body regions", "/admin/features":"Feature management", "/biology/reports":"Manage reports", "/explore":"Explore", "/progress":"Progress", "/activity":"Activity log", "/athlete":"Training day", "/athlete/fueling":"Athlete fueling", "/athlete/recovery":"Athlete recovery", "/athlete/competition":"Competition", "/plan-day":"Plan my day", "/weekly-review":"Weekly review", "/saved-meals":"Saved meals", "/": "Today", "/nutrition": "Food journal", "/meal-planner": "Meal plans", "/precision": "My biology", "/microbiome": "Gut reports", "/log-meal": "Log a meal", "/upload": "Add a report", "/profile": "Profile", "/insights": "Diet coach", "/health-insights": "Progress & insights" };
    document.title = `${labels[location] || "Welcome"} · Bloom`;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location]);
  const isAuthPage = location === "/login" || location === "/signup";
  const showNav = !isAuthPage && user;

  return (
    <div data-bloom-visual={showNav ? "premium" : undefined} className={showNav ? `app-shell ${mode === "athlete" ? "athlete-mode" : "everyday-mode"} min-h-screen bg-background` : "min-h-screen bg-background"}>
      {showNav && <a href="#workspace-content" className="skip-link">Skip to content</a>}
      {showNav && (
        <AppHeader
          userName={user?.username || "Guest"}
          isDarkMode={isDarkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      )}
      {showNav && <AppNavigation />}
      <div id="workspace-content" tabIndex={-1} className={showNav ? "workspace-content" : undefined}>
      <Suspense
        fallback={
          <div className="science-page" role="status">
            Loading your page…
          </div>
        }
      >
        <Switch>
          <Route path="/login">{()=> <PublicAuthRoute component={Login}/>}</Route>
          <Route path="/signup">{()=> <PublicAuthRoute component={Signup}/>}</Route>
          <Route path="/">
            {() => <ProtectedRoute component={HomeExperience} />}
          </Route>
          <Route path="/admin/features"><ProtectedRoute component={FeatureManagement}/></Route>
          <Route path="/biology/reports"><ProtectedRoute component={ReportManagement}/></Route>
          <Route path="/explore"><ProtectedRoute component={Explore}/></Route>
          <Route path="/progress"><ProtectedRoute component={Progress}/></Route>
          <Route path="/athlete/:section?"><ProtectedRoute component={AthleteWorkspace}/></Route>
          <Route path="/plan-day"><ProtectedRoute component={PlanDay}/></Route>
          <Route path="/log-supplement">{()=>null}</Route>
          <Route path="/weekly-review">{()=>null}</Route>
          <Route path="/saved-meals"><ProtectedRoute component={SavedMeals}/></Route>
          <Route path="/nutrition">
            {() => <ProtectedRoute component={NutritionHistory} />}
          </Route>
          <Route path="/pain-preview">{()=>null}</Route>
          <Route path="/body-map-preview"><ProtectedRoute component={BodyMapPreview}/></Route>
          <Route path="/activity">{()=>null}</Route>
          <Route path="/log-meal">{()=>null}</Route>
          <Route path="/microbiome">
            {() => <ProtectedRoute component={Microbiome} />}
          </Route>
          <Route path="/upload">
            {() => <ProtectedRoute component={Upload} />}
          </Route>
          <Route path="/demo">
            {() => <ProtectedRoute component={Demo} />}
          </Route>
          <Route path="/health-insights">
            {() => <Redirect to="/progress" />}
          </Route>
          <Route path="/precision">
            {() => <ProtectedRoute component={PrecisionNutrition} />}
          </Route>
          <Route path="/meal-planner">
            {() => <ProtectedRoute component={PlannerExperience} />}
          </Route>
          <Route path="/insights">
            {() => (
              <Suspense
                fallback={
                  <div role="status" className="science-page">
                    Loading the Diet coach…
                  </div>
                }
              >
                <ProtectedRoute component={ScienceCoach} />
              </Suspense>
            )}
          </Route>
          <Route path="/profile">
            {() => (
              <ProtectedRoute
                component={ProfileWrapper}
                isDarkMode={isDarkMode}
                onToggleDarkMode={toggleDarkMode}
              />
            )}
          </Route>
          <Route component={NotFound} />
        </Switch>
        <QuickLogCaptureRoute path="/activity" retainOnVisit><ProtectedRoute component={ActivityLog}/></QuickLogCaptureRoute>
        <QuickLogCaptureRoute path="/log-meal"><ProtectedRoute component={LogMeal}/></QuickLogCaptureRoute>
        <QuickLogCaptureRoute path="/pain-preview"><ProtectedRoute component={PainMapPreview}/></QuickLogCaptureRoute>
        <QuickLogCaptureRoute path="/log-supplement"><ProtectedRoute component={LogSupplement}/></QuickLogCaptureRoute>
        <QuickLogCaptureRoute path="/weekly-review"><ProtectedRoute component={WeeklyReview}/></QuickLogCaptureRoute>
      </Suspense>
      </div>
      {showNav && <BottomNav />}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LabReportOverlayProvider>
        <ExperienceProvider>
        <TooltipProvider>
          <QuickLogSessionProvider><AppContent /><Toaster /></QuickLogSessionProvider>
        </TooltipProvider>
        </ExperienceProvider>
        </LabReportOverlayProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
