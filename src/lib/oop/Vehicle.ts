/**
 * Abstraction + Inheritance + Factory Pattern.
 */
export type VehicleStatus = "Available" | "Booked" | "Under Maintenance";

export abstract class Vehicle {
  constructor(
    public vehicleId: string,
    public vehicleName: string,
    public brand: string,
    public model: string,
    public registrationNumber: string,
    public rentPerDay: number,
    public status: VehicleStatus,
  ) {}

  checkAvailability(): boolean {
    return this.status === "Available";
  }

  abstract typeName(): "Car" | "Bike";
}

export class Car extends Vehicle {
  constructor(
    vehicleId: string,
    vehicleName: string,
    brand: string,
    model: string,
    registrationNumber: string,
    rentPerDay: number,
    status: VehicleStatus,
    public seatingCapacity: number | null,
  ) {
    super(vehicleId, vehicleName, brand, model, registrationNumber, rentPerDay, status);
  }
  typeName(): "Car" {
    return "Car";
  }
}

export class Bike extends Vehicle {
  constructor(
    vehicleId: string,
    vehicleName: string,
    brand: string,
    model: string,
    registrationNumber: string,
    rentPerDay: number,
    status: VehicleStatus,
    public engineCapacity: number | null,
  ) {
    super(vehicleId, vehicleName, brand, model, registrationNumber, rentPerDay, status);
  }
  typeName(): "Bike" {
    return "Bike";
  }
}

export interface VehicleRow {
  id: string;
  vehicle_name: string;
  vehicle_type: "Car" | "Bike";
  brand: string;
  model: string;
  registration_number: string;
  rent_per_day: number;
  status: VehicleStatus;
  seating_capacity: number | null;
  engine_capacity: number | null;
}

export class VehicleFactory {
  static createVehicle(row: VehicleRow): Vehicle {
    if (row.vehicle_type === "Car") {
      return new Car(
        row.id,
        row.vehicle_name,
        row.brand,
        row.model,
        row.registration_number,
        Number(row.rent_per_day),
        row.status,
        row.seating_capacity,
      );
    }
    return new Bike(
      row.id,
      row.vehicle_name,
      row.brand,
      row.model,
      row.registration_number,
      Number(row.rent_per_day),
      row.status,
      row.engine_capacity,
    );
  }
}
