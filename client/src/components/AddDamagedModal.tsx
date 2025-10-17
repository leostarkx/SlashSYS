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
import type { Product } from "@shared/schema";

interface AddDamagedModalProps {
  productId: string;
  onClose: () => void;
}

export function AddDamagedModal({ productId, onClose }: AddDamagedModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [qty, setQty] = useState(1);

  const { data: product } = useQuery<Product>({
    queryKey: ["/api/products", productId],
  });

  const mutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/damaged", {
        productId,
        qty,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/damaged"] });
      toast({
        title: "تم تسجيل القطع التالفة",
        description: "تم حذفها من المخزون بنجاح",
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
    if (qty < 1 || !product || qty > product.qty) {
      toast({
        title: "كمية غير صحيحة",
        description: `الحد الأقصى المتوفر: ${product?.qty || 0}`,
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
          <DialogTitle>إضافة قطع تالفة</DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-4 top-4"
            onClick={onClose}
            data-testid="button-close-damaged-modal"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>المنتج</Label>
            <div className="mt-2 p-3 bg-muted rounded-md">
              <p className="font-semibold">{product?.name}</p>
              <p className="text-sm text-muted-foreground">
                المتوفر: {product?.qty || 0}
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="damaged-qty">عدد القطع التالفة</Label>
            <Input
              id="damaged-qty"
              type="number"
              min="1"
              max={product?.qty || 0}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="mt-2"
              data-testid="input-damaged-qty"
            />
            <p className="text-xs text-muted-foreground mt-1">
              الحد الأقصى: {product?.qty || 0}
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              className="flex-1"
              disabled={mutation.isPending}
              data-testid="button-save-damaged"
            >
              {mutation.isPending ? "جاري الحفظ..." : "تسجيل"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending}
              data-testid="button-cancel-damaged"
            >
              إلغاء
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
