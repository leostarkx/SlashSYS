import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Undo } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { SaleModal } from "@/components/SaleModal";
import { ReturnModal } from "@/components/ReturnModal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Transaction } from "@shared/schema";

export function TransactionsSection() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [returnTransactionId, setReturnTransactionId] = useState<string | null>(null);
  const [showClearDialog, setShowClearDialog] = useState(false);
  
  const isOwner = user?.role === "صاحب";

  const { data: transactions = [], isLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/transactions/${id}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      toast({ title: "تم حذف الطلب بنجاح" });
    },
  });

  const clearMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", "/api/transactions", undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      toast({ title: "تم تصفية السجل بنجاح" });
      setShowClearDialog(false);
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("هل أنت متأكد من حذف هذا الطلب؟")) {
      deleteMutation.mutate(id);
    }
  };

  const handleReturn = (id: string) => {
    setReturnTransactionId(id);
  };

  if (isLoading) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="h-20 bg-muted" />
        <CardContent className="h-96 bg-muted/50" />
      </Card>
    );
  }

  return (
    <>
      <Card className="shadow-md">
        <CardHeader className="space-y-0 pb-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <CardTitle className="text-xl">سجل البيع والشراء</CardTitle>
            
            <div className="flex gap-2 w-full md:w-auto">
              {isOwner && (
                <Button
                  onClick={() => setShowSaleModal(true)}
                  className="gap-2 flex-1 md:flex-none"
                  data-testid="button-create-sale"
                >
                  <Plus className="w-4 h-4" />
                  إنشاء مبيعات اليوم
                </Button>
              )}
              <Button
                variant="destructive"
                onClick={() => setShowClearDialog(true)}
                className="gap-2"
                data-testid="button-clear-transactions"
              >
                <Trash2 className="w-4 h-4" />
                تصفية
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="overflow-x-auto">
          {transactions.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">لا توجد معاملات مسجلة</p>
              {isOwner && (
                <Button onClick={() => setShowSaleModal(true)} data-testid="button-create-first-sale">
                  <Plus className="w-4 h-4 ml-1" />
                  إنشاء أول عملية بيع
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>النوع</TableHead>
                  <TableHead>البضاعة</TableHead>
                  <TableHead>الكمية</TableHead>
                  <TableHead>السعر الكلي</TableHead>
                  {isOwner && <TableHead>الربح</TableHead>}
                  <TableHead>خصم</TableHead>
                  <TableHead>هدية</TableHead>
                  <TableHead>كمية الهدية</TableHead>
                  <TableHead>إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.date}</TableCell>
                    <TableCell>
                      <Badge variant={t.type === "بيع" ? "default" : "secondary"}>
                        {t.type}
                      </Badge>
                    </TableCell>
                    <TableCell>{t.product}</TableCell>
                    <TableCell>{t.qty}</TableCell>
                    <TableCell>{Number(t.totalPrice).toLocaleString()} د.ع</TableCell>
                    {isOwner && (
                      <TableCell
                        className={`font-bold ${
                          Number(t.profit) >= 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {Number(t.profit).toLocaleString()} د.ع
                      </TableCell>
                    )}
                    <TableCell>{Number(t.discount) || 0}</TableCell>
                    <TableCell>{t.gift || "-"}</TableCell>
                    <TableCell>{t.giftQty || "-"}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {(t.type === "بيع" || !t.type) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleReturn(t.id)}
                            data-testid={`button-return-${t.id}`}
                          >
                            <Undo className="w-3 h-3" />
                          </Button>
                        )}
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(t.id)}
                          data-testid={`button-delete-transaction-${t.id}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {showSaleModal && <SaleModal onClose={() => setShowSaleModal(false)} />}

      {returnTransactionId && (
        <ReturnModal
          transactionId={returnTransactionId}
          onClose={() => setReturnTransactionId(null)}
        />
      )}

      <AlertDialog open={showClearDialog} onOpenChange={setShowClearDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد التصفية</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من تصفية سجل البيع والشراء بالكامل؟ لا يمكن التراجع عن هذا
              الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-clear-transactions">إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => clearMutation.mutate()}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="button-confirm-clear-transactions"
            >
              تأكيد التصفية
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
