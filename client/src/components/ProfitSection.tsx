import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, DollarSign } from "lucide-react";

export function ProfitSection() {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA")
  );
  const [endDate, setEndDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );

  const { data: dailyProfit, isLoading: isDailyLoading } = useQuery({
    queryKey: ["/api/profit/daily", selectedDate],
    enabled: !!selectedDate,
  });

  const { data: monthlyProfit, isLoading: isMonthlyLoading } = useQuery({
    queryKey: ["/api/profit/monthly", selectedMonth],
    enabled: !!selectedMonth,
  });

  const { data: rangeProfit, isLoading: isRangeLoading } = useQuery({
    queryKey: ["/api/profit/range", startDate, endDate],
    enabled: !!startDate && !!endDate,
  });

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-center">تقارير الأرباح</h2>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Daily Profit */}
        <Card data-testid="card-daily-profit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              الربح اليومي
            </CardTitle>
            <CardDescription>اختر يوماً لعرض الربح</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="daily-date">التاريخ</Label>
              <Input
                id="daily-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                data-testid="input-daily-date"
              />
            </div>
            {isDailyLoading ? (
              <p className="text-sm">جاري التحميل...</p>
            ) : (
              <div className="text-center p-4 bg-primary/10 rounded-lg">
                <p className="text-sm text-muted-foreground">الربح</p>
                <p className="text-3xl font-bold text-primary" data-testid="text-daily-profit">
                  {Number(dailyProfit?.profit || 0).toLocaleString()} د.ع
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Profit */}
        <Card data-testid="card-monthly-profit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              الربح الشهري
            </CardTitle>
            <CardDescription>اختر شهراً لعرض الربح</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="monthly-date">الشهر</Label>
              <Input
                id="monthly-date"
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                data-testid="input-monthly-date"
              />
            </div>
            {isMonthlyLoading ? (
              <p className="text-sm">جاري التحميل...</p>
            ) : (
              <div className="text-center p-4 bg-primary/10 rounded-lg">
                <p className="text-sm text-muted-foreground">الربح</p>
                <p className="text-3xl font-bold text-primary" data-testid="text-monthly-profit">
                  {Number(monthlyProfit?.profit || 0).toLocaleString()} د.ع
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Range Profit */}
        <Card data-testid="card-range-profit" className="md:col-span-2 lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              الربح لفترة محددة
            </CardTitle>
            <CardDescription>اختر فترة لعرض الربح</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4">
              <div>
                <Label htmlFor="start-date">من تاريخ</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  data-testid="input-start-date"
                />
              </div>
              <div>
                <Label htmlFor="end-date">إلى تاريخ</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  data-testid="input-end-date"
                />
              </div>
            </div>
            {isRangeLoading ? (
              <p className="text-sm">جاري التحميل...</p>
            ) : (
              <div className="text-center p-4 bg-primary/10 rounded-lg">
                <p className="text-sm text-muted-foreground">الربح</p>
                <p className="text-3xl font-bold text-primary" data-testid="text-range-profit">
                  {Number(rangeProfit?.profit || 0).toLocaleString()} د.ع
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
