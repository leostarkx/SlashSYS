import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, TrendingUp, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { WeeklyProfit } from "@shared/schema";

export function WeeklyProfitSection() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showClearDialog, setShowClearDialog] = useState(false);

  const { data: weeklyProfit = [], isLoading } = useQuery<WeeklyProfit[]>({
    queryKey: ["/api/weekly-profit"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/weekly-profit/${id}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/weekly-profit"] });
      toast({ title: "تم حذف الأسبوع بنجاح" });
    },
  });

  const clearMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", "/api/weekly-profit", undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/weekly-profit"] });
      toast({ title: "تم تصفية سجل الربح بنجاح" });
      setShowClearDialog(false);
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("هل أنت متأكد من حذف هذا الأسبوع؟")) {
      deleteMutation.mutate(id);
    }
  };

  const totalProfit = weeklyProfit.reduce((sum, w) => sum + Number(w.profit), 0);

  if (isLoading) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="h-20 bg-muted" />
        <CardContent className="h-48 bg-muted/50" />
      </Card>
    );
  }

  return (
    <>
      <Card className="shadow-md">
        <CardHeader className="space-y-0 pb-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <CardTitle className="text-xl">سجل الربح الأسبوعي</CardTitle>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-left">
                <p className="text-sm text-muted-foreground">الربح الإجمالي</p>
                <p
                  className={`text-2xl font-bold ${
                    totalProfit >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                  data-testid="text-total-profit"
                >
                  {totalProfit.toLocaleString()} د.ع
                </p>
              </div>

              {weeklyProfit.length > 0 && (
                <Button
                  variant="destructive"
                  onClick={() => setShowClearDialog(true)}
                  data-testid="button-clear-profit"
                >
                  <Trash2 className="w-4 h-4 ml-1" />
                  تصفية
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {weeklyProfit.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">لا توجد أرباح مسجلة</p>
              <p className="text-sm text-muted-foreground mt-2">
                ستظهر الأرباح هنا عند تسجيل المبيعات
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الأسبوع</TableHead>
                    <TableHead>الربح</TableHead>
                    <TableHead>إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {weeklyProfit.map((w) => (
                    <TableRow key={w.id}>
                      <TableCell className="font-medium">{w.week}</TableCell>
                      <TableCell>
                        <span
                          className={`font-bold text-lg ${
                            Number(w.profit) >= 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {Number(w.profit).toLocaleString()} د.ع
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(w.id)}
                          data-testid={`button-delete-profit-${w.id}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={showClearDialog} onOpenChange={setShowClearDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد التصفية</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من تصفية سجل الربح الأسبوعي بالكامل؟ لا يمكن التراجع عن هذا
              الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-clear-profit">إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => clearMutation.mutate()}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="button-confirm-clear-profit"
            >
              تأكيد التصفية
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
