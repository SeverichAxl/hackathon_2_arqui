import { Bell } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export function AppHeader() {
  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b border-border bg-card px-6 print:hidden">
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="border border-border bg-accent text-accent-foreground font-medium">
          Red Metropolitana · Tiempo Real
        </Badge>
      </div>
      <div className="flex items-center gap-4">
        <Bell className="size-5 text-primary" />
        <div className="flex items-center gap-2.5">
          <Avatar className="size-8 border border-border">
            <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
              CC
            </AvatarFallback>
          </Avatar>
          <div className="text-sm leading-tight">
            <p className="font-medium text-foreground">Centro de Control</p>
            <p className="text-xs text-muted-foreground">operador@urbanflow.bo</p>
          </div>
        </div>
      </div>
    </header>
  );
}
