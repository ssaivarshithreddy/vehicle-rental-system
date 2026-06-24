import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Car, CalendarCheck, Wrench, Users, IndianRupee, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — RentEase" }] }),
  component: Dashboard,
});

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card>
      <CardContent className="p-5 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
        </div>
        <div className="h-10 w-10 rounded-md bg-secondary grid place-items-center text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

interface DashboardData {
  customers?: number;
  vehicles?: number;
  bookings?: number;
  revenue?: number;
  maint?: number;
  chart?: { name: string; revenue: number; bookings: number }[];
  totalBookings?: number;
  active?: number;
  completed?: number;
  available?: number;
}

function Dashboard() {
  const { user, role } = useAuth();
  const isAdmin = role === "admin";
  const [data, setData] = useState<DashboardData>({
    customers: 0,
    vehicles: 0,
    bookings: 0,
    revenue: 0,
    maint: 0,
    chart: [],
  });

  useEffect(() => {
    (async () => {
      if (isAdmin) {
        const [c, v, b, p, m] = await Promise.all([
          supabase.from("profiles").select("id", { count: "exact", head: true }),
          supabase.from("vehicles").select("id, status", { count: "exact" }),
          supabase.from("bookings").select("id, status, total_amount, created_at, start_date"),
          supabase.from("payments").select("amount, payment_status, payment_date"),
          supabase.from("maintenance").select("id, status"),
        ]);
        const paymentsData =
          (p.data as unknown as {
            amount: number;
            payment_status: string;
            payment_date: string;
          }[]) ?? [];
        const bookingsData =
          (b.data as unknown as {
            id: string;
            status: string;
            total_amount: number;
            created_at: string;
            start_date: string;
          }[]) ?? [];
        const maintenanceData = (m.data as unknown as { id: string; status: string }[]) ?? [];

        const revenue = paymentsData
          .filter((x) => x.payment_status === "Successful")
          .reduce((s, x) => s + Number(x.amount), 0);
        const maint = maintenanceData.filter((x) => x.status !== "Completed").length;
        const active = bookingsData.filter((x) =>
          ["Pending", "Confirmed"].includes(x.status),
        ).length;

        // Last 6 months revenue
        const months: { name: string; revenue: number; bookings: number }[] = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const key = d.toLocaleString("default", { month: "short" });
          const monthRev = paymentsData
            .filter((x) => {
              const pd = new Date(x.payment_date);
              return (
                x.payment_status === "Successful" &&
                pd.getMonth() === d.getMonth() &&
                pd.getFullYear() === d.getFullYear()
              );
            })
            .reduce((s, x) => s + Number(x.amount), 0);
          const monthBookings = bookingsData.filter((x) => {
            const pd = new Date(x.created_at);
            return pd.getMonth() === d.getMonth() && pd.getFullYear() === d.getFullYear();
          }).length;
          months.push({ name: key, revenue: monthRev, bookings: monthBookings });
        }

        setData({
          customers: c.count ?? 0,
          vehicles: v.count ?? 0,
          bookings: active,
          revenue,
          maint,
          chart: months,
        });
      } else if (user) {
        const [b, v] = await Promise.all([
          supabase.from("bookings").select("id, status").eq("customer_id", user.id),
          supabase.from("vehicles").select("id, status").eq("status", "Available"),
        ]);
        const userBookings = (b.data as unknown as { id: string; status: string }[]) ?? [];
        const availableVehicles = (v.data as unknown as { id: string; status: string }[]) ?? [];
        setData({
          totalBookings: userBookings.length,
          active: userBookings.filter((x) => ["Pending", "Confirmed"].includes(x.status)).length,
          completed: userBookings.filter((x) => x.status === "Completed").length,
          available: availableVehicles.length,
        });
      }
    })();
  }, [isAdmin, user]);

  if (isAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Admin Dashboard</h2>
          <p className="text-sm text-muted-foreground">Business overview at a glance.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Stat label="Customers" value={data.customers} icon={Users} />
          <Stat label="Vehicles" value={data.vehicles} icon={Car} />
          <Stat label="Active Bookings" value={data.bookings} icon={CalendarCheck} />
          <Stat
            label="Revenue (INR)"
            value={`₹${Number(data.revenue).toLocaleString()}`}
            icon={IndianRupee}
          />
          <Stat label="In Maintenance" value={data.maint} icon={Wrench} />
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Revenue & Bookings</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="revenue" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="bookings" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Welcome back</h2>
        <p className="text-sm text-muted-foreground">{user?.email}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Available Vehicles" value={data.available ?? 0} icon={Car} />
        <Stat label="Total Bookings" value={data.totalBookings ?? 0} icon={CalendarCheck} />
        <Stat label="Active Rentals" value={data.active ?? 0} icon={TrendingUp} />
        <Stat label="Completed" value={data.completed ?? 0} icon={Wrench} />
      </div>
      <Card>
        <CardContent className="p-6 flex items-center justify-between">
          <div>
            <h3 className="font-medium">Find your next ride</h3>
            <p className="text-sm text-muted-foreground">
              Browse our fleet of cars and bikes available for rent.
            </p>
          </div>
          <Link
            to="/vehicles"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Browse Vehicles
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
