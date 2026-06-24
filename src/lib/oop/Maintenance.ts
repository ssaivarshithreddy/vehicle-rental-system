import { db } from "./DatabaseConnection";

export type MaintenanceStatus = "Scheduled" | "In Progress" | "Completed";

export class Maintenance {
  constructor(
    public maintenanceId: string,
    public vehicleId: string,
    public serviceDate: string,
    public serviceType: string,
    public cost: number,
    public status: MaintenanceStatus,
  ) {}

  static async schedule(input: {
    vehicleId: string;
    serviceDate: string;
    serviceType: string;
    cost: number;
  }) {
    return db()
      .from("maintenance")
      .insert({
        vehicle_id: input.vehicleId,
        service_date: input.serviceDate,
        service_type: input.serviceType,
        cost: input.cost,
        status: "Scheduled",
      })
      .select()
      .single();
  }

  static async update(
    id: string,
    patch: Partial<{
      status: MaintenanceStatus;
      cost: number;
      service_type: string;
      service_date: string;
    }>,
  ) {
    return db().from("maintenance").update(patch).eq("id", id);
  }

  static async remove(id: string) {
    return db().from("maintenance").delete().eq("id", id);
  }
}
