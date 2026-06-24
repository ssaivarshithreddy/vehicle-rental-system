import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/customers")({
  head: () => ({ meta: [{ title: "Customers — RentEase" }] }),
  component: CustomersPage,
});

type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  license_number: string | null;
  created_at: string;
};

type CustomerRow = Profile & {
  total: number;
  active: number;
};

function CustomersPage() {
  const { role } = useAuth();
  const [rows, setRows] = useState<CustomerRow[]>([]);

  useEffect(() => {
    if (role !== "admin") return;
    (async () => {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });
      const { data: bookings } = await supabase.from("bookings").select("customer_id, status");
      const map = new Map<string, { total: number; active: number }>();
      ((bookings as unknown as { customer_id: string; status: string }[]) ?? []).forEach((b) => {
        const c = map.get(b.customer_id) ?? { total: 0, active: 0 };
        c.total++;
        if (["Pending", "Confirmed"].includes(b.status)) c.active++;
        map.set(b.customer_id, c);
      });
      setRows(
        ((profiles as unknown as Profile[]) ?? []).map((p) => ({
          ...p,
          ...(map.get(p.id) ?? { total: 0, active: 0 }),
        })),
      );
    })();
  }, [role]);

  if (role !== "admin") return <p className="text-muted-foreground">Admin access required.</p>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Customers</h2>
        <p className="text-sm text-muted-foreground">
          All registered customers and their activity.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Customers ({rows.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>License #</TableHead>
                <TableHead>Total Bookings</TableHead>
                <TableHead>Active</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs">{r.id.slice(0, 8)}</TableCell>
                  <TableCell className="font-medium">{r.full_name || "—"}</TableCell>
                  <TableCell>{r.email}</TableCell>
                  <TableCell>{r.phone || "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{r.license_number || "—"}</TableCell>
                  <TableCell>{r.total}</TableCell>
                  <TableCell>{r.active}</TableCell>
                  <TableCell className="text-sm">
                    {new Date(r.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
