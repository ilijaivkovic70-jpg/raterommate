"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateProfile, type ProfileState } from "../actions";

export type Dorm = { id: number; naziv: string; grad: string };

export type ProfileValues = {
  display_name: string | null;
  fakultet: string | null;
  dorm_id: number | null;
  room_number: string | null;
  bio: string | null;
  show_in_leaderboard: boolean;
};

const fieldClass =
  "w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

export function ProfileForm({
  profile,
  dorms,
}: {
  profile: ProfileValues;
  dorms: Dorm[];
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    updateProfile,
    {}
  );

  // Domovi grupisani po gradu.
  const cities = Array.from(new Set(dorms.map((d) => d.grad)));

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="display_name" className="text-sm font-medium">
          Ime (kako te drugi vide)
        </label>
        <Input
          id="display_name"
          name="display_name"
          defaultValue={profile.display_name ?? ""}
          maxLength={50}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="fakultet" className="text-sm font-medium">
          Fakultet
        </label>
        <Input
          id="fakultet"
          name="fakultet"
          defaultValue={profile.fakultet ?? ""}
          maxLength={100}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="dorm_id" className="text-sm font-medium">
          Dom
        </label>
        <select
          id="dorm_id"
          name="dorm_id"
          defaultValue={profile.dorm_id ?? ""}
          className={`${fieldClass} h-11`}
        >
          <option value="">— Izaberi dom —</option>
          {cities.map((grad) => (
            <optgroup key={grad} label={grad}>
              {dorms
                .filter((d) => d.grad === grad)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.naziv}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="room_number" className="text-sm font-medium">
          Broj sobe
        </label>
        <Input
          id="room_number"
          name="room_number"
          defaultValue={profile.room_number ?? ""}
          maxLength={10}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="bio" className="text-sm font-medium">
          Kratak opis (do 300 znakova)
        </label>
        <textarea
          id="bio"
          name="bio"
          defaultValue={profile.bio ?? ""}
          maxLength={300}
          rows={3}
          className={fieldClass}
        />
      </div>

      <div className="flex items-center gap-2">
        <input
          id="show_in_leaderboard"
          name="show_in_leaderboard"
          type="checkbox"
          defaultChecked={profile.show_in_leaderboard}
          className="h-5 w-5 rounded border-input"
        />
        <label htmlFor="show_in_leaderboard" className="text-sm font-medium">
          Prikaži me na rang listi
        </label>
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="text-sm text-success">
          Profil je sačuvan.
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Čuvam..." : "Sačuvaj profil"}
      </Button>
    </form>
  );
}
