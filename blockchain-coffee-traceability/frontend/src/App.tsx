import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { seedAccountIndexFromProvider } from './utils';
import AdminView from "./Admin.tsx";
import HomeView from "./components/Home";
import SellView from "./components/Sell";
import QuickAccountSwitchView from "./components/QuickAccountSwitch";
import FarmerView from "./components/Farmer";
import RoasterView from "./components/Roaster";
import BrewerView from "./components/Brewer";
import RatingView from "./components/Rating";
import VerifyView from "./components/Verify";
import DashboardView from "./components/Dashboard";
import { CONTRACT_ADDRESS, ABI } from "./contract";


export default function App(){
  useEffect(()=>{ seedAccountIndexFromProvider().catch(()=>{}); }, []);

return(

<>
  <QuickAccountSwitchView />
  <BrowserRouter>
  <Routes>

<Route
path="/"
element={<HomeView/>}
/>

<Route
path="/dashboard"
element={<DashboardView/>}
/>

<Route
path="/farmer"
element={<FarmerView/>}
/>

<Route
path="/sell"
element={<SellView/>}
/>

<Route
path="/roaster"
element={<RoasterView/>}
/>

<Route
path="/brewer"
element={<BrewerView/>}
/>

<Route
path="/rating"
element={<RatingView/>}
/>

<Route
path="/verify/:id"
element={<VerifyView/>}
/>

<Route
 path="/admin"
 element={<AdminView/>}
 />

</Routes>

</BrowserRouter>
</>

);

}