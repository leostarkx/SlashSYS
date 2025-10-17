import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import type { SalesStatItem } from "@shared/schema";

export function SalesStatsSection() {
  const { toast } = useToast();
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");

  const { data: salesStats = [], isLoading } = useQuery<SalesStatItem[]>({
    queryKey: ["/api/sales-stats", month, day],
    enabled: !!(month || day),
  });

  const handleExportPDF = () => {
    // TODO: Implement PDF export
    toast({
      title: "قريباً",
      description: "ميزة تصدير PDF ستكون متاحة قريباً",
    });
  };

  return (
    <Card className="shadow-md">
      <CardHeader className="space-y-0 pb-4">
        <CardTitle className="text-xl mb-4">إحصائيات أكثر القطع مبيعًا</CardTitle>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1">
            <Label htmlFor="month-stat" className="mb-2 block text-sm">
              شهر
            </Label>
            <Input
              id="month-stat"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              data-testid="input-sales-month"
            />
          </div>

          <div className="flex-1">
            <Label htmlFor="day-stat" className="mb-2 block text-sm">
              يوم
            </Label>
            <Input
              id="day-stat"
              type="date"
              value={day}
              onChange={(e) => setDay(e.target.value)}
              data-testid="input-sales-day"
            />
          </div>

          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={handleExportPDF}
              className="gap-2"
              data-testid="button-export-sales-pdf"
            >
              <FileDown className="w-4 h-4" />
              تصدير PDF
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="overflow-x-auto">
        {!month && !day ? (
          <div className="text-center py-12">
            <TrendingUp className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">
              اختر شهر أو يوم لعرض الإحصائيات
            </p>
          </div>
        ) : isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground mt-4">جاري التحميل...</p>
          </div>
        ) : salesStats.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">لا توجد مبيعات في الفترة المختارة</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الترتيب</TableHead>
                  <TableHead>اسم البضاعة</TableHead>
                  <TableHead>الكمية المباعة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salesStats.map((stat, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-bold">
                      <Badge variant={index < 3 ? "default" : "secondary"}>
                        #{stat.rank}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{stat.name}</TableCell>
                    <TableCell>
                      <span className="font-bold text-green-600 text-lg">
                        {stat.qty}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">إجمالي القطع المباعة</p>
              <p className="text-2xl font-bold text-primary">
                {salesStats.reduce((sum, stat) => sum + stat.qty, 0)} قطعة
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
