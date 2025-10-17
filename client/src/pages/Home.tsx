import { useState } from "react";
import { Package, TrendingUp, AlertTriangle, Gift, DollarSign, LogOut, Settings } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { ProductsSection } from "@/components/ProductsSection";
import { TransactionsSection } from "@/components/TransactionsSection";
import { WeeklyProfitSection } from "@/components/WeeklyProfitSection";
import { DamagedStatsSection } from "@/components/DamagedStatsSection";
import { SalesStatsSection } from "@/components/SalesStatsSection";
import { BundlesSection } from "@/components/BundlesSection";
import { ProfitSection } from "@/components/ProfitSection";
import { SettingsSection } from "@/components/SettingsSection";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [activeTab, setActiveTab] = useState<string>("products");
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const tabs = [
    { id: "products", label: "المنتجات", icon: Package },
    { id: "transactions", label: "المعاملات", icon: TrendingUp },
    { id: "bundles", label: "البكجات", icon: Gift },
    { id: "profit", label: "الأرباح", icon: DollarSign, ownerOnly: true },
    { id: "damaged", label: "القطع التالفة", icon: AlertTriangle },
    { id: "settings", label: "الإعدادات", icon: Settings, ownerOnly: true },
  ];

  const handleLogout = async () => {
    await logout();
    toast({
      title: "تم تسجيل الخروج",
      description: "نراك قريباً",
    });
    setLocation("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="https://i.ibb.co/1tqrtNrr/logo.png"
                alt="شعار سلاش"
                className="w-12 h-12 rounded-full border-2 border-primary shadow-md"
              />
              <div>
                <h1 className="text-2xl font-bold text-primary">
                  لوحة إدارة البضائع - سلاش
                </h1>
                <p className="text-sm text-muted-foreground">
                  {user?.username} ({user?.role})
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="gap-2"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
              تسجيل خروج
            </Button>
          </div>

          {/* Tabs Navigation */}
          <nav className="flex gap-2 mt-4 flex-wrap justify-center">
            {tabs
              .filter((tab) => !tab.ownerOnly || user?.role === "صاحب")
              .map((tab) => {
                const Icon = tab.icon;
                return (
                  <Button
                    key={tab.id}
                    variant={activeTab === tab.id ? "default" : "ghost"}
                    onClick={() => setActiveTab(tab.id)}
                    className="gap-2"
                    data-testid={`tab-${tab.id}`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </Button>
                );
              })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6 space-y-6">
        {activeTab === "products" && (
          <div className="space-y-6 animate-fade-in">
            <ProductsSection />
            {user?.role === "صاحب" && <WeeklyProfitSection />}
          </div>
        )}

        {activeTab === "transactions" && (
          <div className="space-y-6 animate-fade-in">
            <TransactionsSection />
          </div>
        )}

        {activeTab === "bundles" && (
          <div className="space-y-6 animate-fade-in">
            <BundlesSection />
          </div>
        )}

        {activeTab === "profit" && user?.role === "صاحب" && (
          <div className="space-y-6 animate-fade-in">
            <ProfitSection />
          </div>
        )}

        {activeTab === "damaged" && (
          <div className="space-y-6 animate-fade-in">
            <DamagedStatsSection />
            <SalesStatsSection />
          </div>
        )}

        {activeTab === "settings" && user?.role === "صاحب" && (
          <div className="space-y-6 animate-fade-in">
            <SettingsSection />
          </div>
        )}
      </main>
    </div>
  );
}
