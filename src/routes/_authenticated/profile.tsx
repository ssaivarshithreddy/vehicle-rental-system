import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — RentEase" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const [f, setF] = useState({ full_name: "", phone: "", license_number: "", email: "" });

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data)
          setF({
            full_name: data.full_name ?? "",
            phone: data.phone ?? "",
            license_number: data.license_number ?? "",
            email: data.email ?? "",
          });
      });
  }, [user]);

  const save = async () => {
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: f.full_name, phone: f.phone, license_number: f.license_number })
      .eq("id", user!.id);
    if (error) toast.error(error.message);
    else toast.success("Profile updated");
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h2 className="text-xl font-semibold">My Profile</h2>
        <p className="text-sm text-muted-foreground">Update your account details.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={f.email} disabled />
          </div>
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input
              value={f.full_name}
              onChange={(e) => setF({ ...f, full_name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Phone</Label>
            <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>License Number</Label>
            <Input
              value={f.license_number}
              onChange={(e) => setF({ ...f, license_number: e.target.value })}
            />
          </div>
          <Button onClick={save}>Save Changes</Button>
        </CardContent>
      </Card>
    </div>
  );
}
