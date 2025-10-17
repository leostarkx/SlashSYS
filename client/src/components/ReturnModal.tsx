import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Transaction } from "@shared/schema";

interface ReturnModalProps {
  transactionId: string;
  onClose: () => void;
}

export function ReturnModal({ transactionId, onClose }: ReturnModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [returnQty, setReturnQty] = useState(1);
  const [damagedQty, setDamagedQty] = useState(0);

  const { data: transaction } = useQuery<Transaction>({
    queryKey: ["/api/transactions", transactionId],
  });

  const mutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/transactions/${transactionId}/return`, {
        returnQty,
        damagedQty,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/weekly-profit"] });
      queryClient.invalidateQueries({ queryKey: ["/api/damaged"] });
      toast({
        title: "تم الاسترجاع بنجاح!",
        description: "تم إعادة الكمية للمخزون وتسجيل القطع التالفة",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "حدث خطأ",
        description: "يرجى المحاولة مرة أخرى",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !transaction ||
      returnQty < 1 ||
      returnQty > transaction.qty ||
      damagedQty < 0 ||
      damagedQty > returnQty
    ) {
      toast({
        title: "كمية غير صحيحة",
        description: "يرجى التحقق من الكميات المدخلة",
        variant: "destructive",
      });
      return;
    }

    mutation.mutate();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>استرجاع مبيعات</DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-4 top-4"
            onClick={onClose}
            data-testid="button-close-return-modal"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {transaction && (
            <div className="p-3 bg-muted rounded-md space-y-1">
              <p className="font-semibold">{transaction.product}</p>
              <p className="text-sm text-muted-foreground">
                الكمية المباعة: {transaction.qty}
              </p>
              <p className="text-sm text-muted-foreground">
                السعر: {Number(transaction.totalPrice).toLocaleString()} د.ع
              </p>
            </div>
          )}

          <div>
            <Label htmlFor="return-qty">كمية الاسترجاع</Label>
            <Input
              id="return-qty"
              type="number"
              min="1"
              max={transaction?.qty || 1}
              value={returnQty}
              onChange={(e) => setReturnQty(Number(e.target.value))}
              className="mt-2"
              data-testid="input-return-qty"
            />
            <p className="text-xs text-muted-foreground mt-1">
              الحد الأقصى: {transaction?.qty || 0}
            </p>
          </div>

          <div>
            <Label htmlFor="damaged-qty">عدد القطع التالفة من المسترجع</Label>
            <Input
              id="damaged-qty"
              type="number"
              min="0"
              max={returnQty}
              value={damagedQty}
              onChange={(e) => setDamagedQty(Number(e.target.value))}
              className="mt-2"
              data-testid="input-return-damaged-qty"
            />
            <p className="text-xs text-muted-foreground mt-1">
              القطع التالفة سيتم حذفها من المخزون
            </p>
          </div>

          <div className="p-3 bg-muted rounded-md">
            <p className="text-sm text-muted-foreground mb-1">سيتم:</p>
            <ul className="text-sm space-y-1">
              <li>إعادة {returnQty - damagedQty} قطع للمخزون</li>
              {damagedQty > 0 && <li>تسجيل {damagedQty} قطع تالفة</li>}
              <li>تعديل سجل الربح الأسبوعي</li>
            </ul>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              className="flex-1"
              disabled={mutation.isPending}
              data-testid="button-confirm-return"
            >
              {mutation.isPending ? "جاري التنفيذ..." : "تأكيد الاسترجاع"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending}
              data-testid="button-cancel-return"
            >
              إلغاء
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
