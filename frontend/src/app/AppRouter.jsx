import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from '../routes/ProtectedRoute';
import LoginPage from '../features/auth/pages/LoginPage';
import UnauthorizedPage from '../features/auth/pages/UnauthorizedPage';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import UsersListPage from '../features/users/pages/UsersListPage';
import CustomersListPage from '../features/customers/pages/CustomersListPage';
import TripsListPage from '../features/trips/pages/TripsListPage';
import DriverTripCreatePage from '../features/trips/pages/DriverTripCreatePage';
import BusinessTripsPage from '../features/trips/pages/BusinessTripsPage';
import LocationsListPage from '../features/locations/pages/LocationsListPage';
import VehiclesListPage from '../features/vehicles/pages/VehiclesListPage';
import SettingsPage from '../features/settings/pages/SettingsPage';
import LiveTrackingPage from '../features/tracking/pages/LiveTrackingPage';
import DriverTrackingPage from '../features/tracking/pages/DriverTrackingPage';
import DriverStatusPage from '../features/drivers/pages/DriverStatusPage';

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<DashboardPage />} />

          <Route element={<ProtectedRoute permissions={['trips:read']} />}>
            <Route path="/trips" element={<TripsListPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['trips:create']} />}>
            <Route path="/trips/new" element={<DriverTripCreatePage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['trips:read']} />}>
            <Route path="/business-trips" element={<BusinessTripsPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['trips:update']} />}>
            <Route path="/live-tracking" element={<LiveTrackingPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['trips:read']} />}>
            <Route path="/driver-tracking" element={<DriverTrackingPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['drivers:read']} />}>
            <Route path="/driver-status" element={<DriverStatusPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['customers:read']} />}>
            <Route path="/customers" element={<CustomersListPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['vehicles:read']} />}>
            <Route path="/vehicles" element={<VehiclesListPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['vehicles:read']} />}>
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['users:read']} />}>
            <Route path="/users" element={<UsersListPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
