import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Maintenance, type MaintenanceStatus } from "@/lib/oop/Maintenance";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/maintenance")({
  head: () => ({ meta: [{ title: "Maintenance — RentEase" }] }),
  component: MaintenancePage,
});

type Row = {
  id: string;
  vehicle_id: string;
  service_date: string;
  service_type: string;
  cost: number;
  status: MaintenanceStatus;
  vehicles: { vehicle_name: string } | null;
};

function MaintenancePage() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const [rows, setRows] = useState<Row[]>([]);
  const [vehicles, setVehicles] = useState<{ id: string; vehicle_name: string }[]>([]);

  const load = async () => {
    const [{ data: m }, { data: v }] = await Promise.all([
      supabase
        .from("maintenance")
        .select("*, vehicles(vehicle_name)")
        .order("service_date", { ascending: false }),
      supabase.from("vehicles").select("id, vehicle_name").order("vehicle_name"),
    ]);
    setRows((m as unknown as Row[]) ?? []);
    setVehicles(v ?? []);
  };
  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id: string, status: MaintenanceStatus) => {
    const { error } = await Maintenance.update(id, { status });
    if (error) toast.error(error.message);
    else load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Maintenance Records</h2>
          <p className="text-sm text-muted-foreground">
            Vehicle service history and scheduled work.
          </p>
        </div>
        {isAdmin && <ScheduleDialog vehicles={vehicles} onSaved={load} />}
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Records ({rows.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Service Date</TableHead>
                <TableHead>Service Type</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Status</TableHead>
                {isAdmin && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs">{r.id.slice(0, 8)}</TableCell>
                  <TableCell>{r.vehicles?.vehicle_name}</TableCell>
                  <TableCell>{r.service_date}</TableCell>
                  <TableCell>{r.service_type}</TableCell>
                  <TableCell>₹{Number(r.cost).toLocaleString()}</TableCell>
                  <TableCell>
                    {isAdmin ? (
                      <Select
                        value={r.status}
                        onValueChange={(v) => setStatus(r.id, v as MaintenanceStatus)}
                      >
                        <SelectTrigger className="w-36 h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Scheduled">Scheduled</SelectItem>
                          <SelectItem value="In Progress">In Progress</SelectItem>
                          <SelectItem value="Completed">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge>{r.status}</Badge>
                    )}
                  </TableCell>
                  {isAdmin && (
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          if (!confirm("Delete record?")) return;
                          const { error } = await Maintenance.remove(r.id);
                          if (error) toast.error(error.message);
                          else load();
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={isAdmin ? 7 : 6}
                    className="text-center text-muted-foreground py-8"
                  >
                    No records.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function ScheduleDialog({
  vehicles,
  onSaved,
}: {
  vehicles: { id: string; vehicle_name: string }[];
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    vehicle_id: "",
    service_date: new Date().toISOString().slice(0, 10),
    service_type: "",
    cost: 0,
  });
  const save = async () => {
    if (!f.vehicle_id || !f.service_type) return toast.error("Fill all fields");
    const { error } = await Maintenance.schedule({
      vehicleId: f.vehicle_id,
      serviceDate: f.service_date,
      serviceType: f.service_type,
      cost: Number(f.cost),
    });
    if (error) return toast.error(error.message);
    toast.success("Scheduled");
    setOpen(false);
    onSaved();
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-1" /> Schedule
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule Maintenance</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Vehicle</Label>
            <Select value={f.vehicle_id} onValueChange={(v) => setF({ ...f, vehicle_id: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Select vehicle" />
              </SelectTrigger>
              <SelectContent>
                {vehicles.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.vehicle_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Service Date</Label>
            <Input
              type="date"
              value={f.service_date}
              onChange={(e) => setF({ ...f, service_date: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Service Type</Label>
            <Input
              value={f.service_type}
              placeholder="e.g. Oil change"
              onChange={(e) => setF({ ...f, service_type: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Cost (₹)</Label>
            <Input
              type="number"
              value={f.cost}
              onChange={(e) => setF({ ...f, cost: Number(e.target.value) })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={save}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
