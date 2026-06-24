/**
 * Abstraction + Inheritance + Polymorphism.
 * Abstract User -> Customer / Admin.
 */
import { db } from "./DatabaseConnection";

export abstract class User {
  constructor(
    public readonly userId: string,
    public name: string,
    public email: string,
  ) {}

  async logout(): Promise<void> {
    await db().auth.signOut();
  }

  abstract role(): "admin" | "customer";
}

export class Customer extends User {
  constructor(
    userId: string,
    name: string,
    email: string,
    public phone: string | null,
    public licenseNumber: string | null,
  ) {
    super(userId, name, email);
  }
  role(): "customer" {
    return "customer";
  }

  async updateProfile(
    patch: Partial<{ full_name: string; phone: string; license_number: string }>,
  ) {
    return db().from("profiles").update(patch).eq("id", this.userId);
  }
}

export class Admin extends User {
  role(): "admin" {
    return "admin";
  }
}
