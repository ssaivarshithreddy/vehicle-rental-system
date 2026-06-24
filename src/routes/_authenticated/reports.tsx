import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Download } from "lucide-react";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Reports — RentEase" }] }),
  component: ReportsPage,
});

const COLORS = [
  "var(--accent)",
  "var(--primary)",
  "var(--success)",
  "var(--warning)",
  "var(--destructive)",
];

type ReportBookingItem = {
  id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  total_amount: number;
  status: string;
  vehicles: { vehicle_name: string } | null;
};

type ReportPaymentItem = {
  amount: number;
  payment_status: string;
  payment_date: string;
};

interface ReportsData {
  revenue: { name: string; revenue: number }[];
  vehicleUsage: { name: string; days: number }[];
  statuses: { name: string; value: number }[];
  rawBookings: ReportBookingItem[];
  rawPayments: ReportPaymentItem[];
}

function ReportsPage() {
  const { role } = useAuth();
  const [data, setData] = useState<ReportsData>({
    revenue: [],
    vehicleUsage: [],
    statuses: [],
    rawBookings: [],
    rawPayments: [],
  });

  useEffect(() => {
    if (role !== "admin") return;
    (async () => {
      const [b, p] = await Promise.all([
        supabase.from("bookings").select("*, vehicles(vehicle_name)"),
        supabase.from("payments").select("*"),
      ]);
      const bookings = (b.data as unknown as ReportBookingItem[]) ?? [];
      const payments = (p.data as unknown as ReportPaymentItem[]) ?? [];

      const months: { name: string; revenue: number }[] = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const name = d.toLocaleString("default", { month: "short", year: "2-digit" });
        const rev = payments
          .filter((x) => {
            const pd = new Date(x.payment_date);
            return (
              x.payment_status === "Successful" &&
              pd.getMonth() === d.getMonth() &&
              pd.getFullYear() === d.getFullYear()
            );
          })
          .reduce((s, x) => s + Number(x.amount), 0);
        months.push({ name, revenue: rev });
      }

      const usage = new Map<string, number>();
      bookings.forEach((b) => {
        const k = b.vehicles?.vehicle_name ?? "—";
        usage.set(k, (usage.get(k) ?? 0) + Number(b.total_days));
      });
      const vehicleUsage = Array.from(usage.entries())
        .map(([name, days]) => ({ name, days }))
        .sort((a, b) => b.days - a.days)
        .slice(0, 8);

      const statusMap = new Map<string, number>();
      bookings.forEach((b) => statusMap.set(b.status, (statusMap.get(b.status) ?? 0) + 1));
      const statuses = Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));

      setData({
        revenue: months,
        vehicleUsage,
        statuses,
        rawBookings: bookings,
        rawPayments: payments,
      });
    })();
  }, [role]);

  const exportCSV = () => {
    const header = "Booking ID,Vehicle,Start,End,Days,Amount,Status\n";
    const rows = data.rawBookings
      .map(
        (b) =>
          `${b.id},${b.vehicles?.vehicle_name ?? ""},${b.start_date},${b.end_date},${b.total_days},${b.total_amount},${b.status}`,
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "bookings-report.csv";
    a.click();
  };

  if (role !== "admin") return <p className="text-muted-foreground">Admin access required.</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Reports</h2>
          <p className="text-sm text-muted-foreground">
            Revenue, vehicle usage and booking statistics.
          </p>
        </div>
        <Button variant="outline" onClick={exportCSV}>
          <Download className="h-4 w-4 mr-1" /> Export Bookings CSV
        </Button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Revenue</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="revenue" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Booking Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.statuses} dataKey="value" nameKey="name" outerRadius={90} label>
                  {data.statuses.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Top Vehicles by Rental Days</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.vehicleUsage}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="days" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
