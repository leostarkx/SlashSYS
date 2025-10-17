import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Product } from "@shared/schema";

interface SaleItemData {
  productId: string;
  qty: number;
  price: number;
  discount: number;
  giftProductId?: string;
  giftQty: number;
}

interface SaleModalProps {
  onClose: () => void;
}

export function SaleModal({ onClose }: SaleModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [saleItems, setSaleItems] = useState<SaleItemData[]>([
    { productId: "", qty: 1, price: 0, discount: 0, giftProductId: "", giftQty: 0 },
  ]);

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const mutation = useMutation({
    mutationFn: async (items: SaleItemData[]) => {
      return apiRequest("POST", "/api/sales", { items });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/weekly-profit"] });
      toast({
        title: "تم تسجيل عملية البيع بنجاح!",
      });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "فشل تسجيل البيع",
        description: error.message || "يرجى التحقق من البيانات والمحاولة مرة أخرى",
        variant: "destructive",
      });
    },
  });

  const handleAddItem = () => {
    setSaleItems([
      ...saleItems,
      { productId: "", qty: 1, price: 0, discount: 0, giftProductId: "", giftQty: 0 },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (saleItems.length > 1) {
      setSaleItems(saleItems.filter((_, i) => i !== index));
    }
  };

  const handleProductChange = (index: number, productId: string) => {
    const product = products.find((p) => p.id === productId);
    const newItems = [...saleItems];
    newItems[index] = {
      ...newItems[index],
      productId,
      price: Number(product?.salePrice) || 0,
    };
    setSaleItems(newItems);
  };

  const handleFieldChange = (
    index: number,
    field: keyof SaleItemData,
    value: string | number
  ) => {
    const newItems = [...saleItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setSaleItems(newItems);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    for (const item of saleItems) {
      if (!item.productId || item.qty < 1 || item.price < 0) {
        toast({
          title: "بيانات غير صحيحة",
          description: "يرجى التأكد من إدخال جميع البيانات بشكل صحيح",
          variant: "destructive",
        });
        return;
      }

      const product = products.find((p) => p.id === item.productId);
      if (!product || product.qty < item.qty) {
        toast({
          title: "كمية غير كافية",
          description: `لا توجد كمية كافية من "${product?.name || "المنتج"}"`,
          variant: "destructive",
        });
        return;
      }

      if (item.giftProductId) {
        const giftProduct = products.find((p) => p.id === item.giftProductId);
        if (!giftProduct || giftProduct.qty < item.giftQty) {
          toast({
            title: "كمية هدية غير كافية",
            description: `لا توجد كمية كافية للهدية "${giftProduct?.name || "المنتج"}"`,
            variant: "destructive",
          });
          return;
        }
      }
    }

    mutation.mutate(saleItems);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">إنشاء مبيعات اليوم</DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-4 top-4"
            onClick={onClose}
            data-testid="button-close-sale-modal"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {saleItems.map((item, index) => {
            const selectedProduct = products.find((p) => p.id === item.productId);

            return (
              <div
                key={index}
                className="p-4 border rounded-lg space-y-3 bg-card relative"
              >
                {saleItems.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute left-2 top-2"
                    onClick={() => handleRemoveItem(index)}
                    data-testid={`button-remove-sale-item-${index}`}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <Label>المنتج</Label>
                    <Select
                      value={item.productId}
                      onValueChange={(value) => handleProductChange(index, value)}
                    >
                      <SelectTrigger className="mt-2" data-testid={`select-sale-product-${index}`}>
                        <SelectValue placeholder="اختر المنتج" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} - متوفر: {p.qty}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>الكمية</Label>
                    <Input
                      type="number"
                      min="1"
                      max={selectedProduct?.qty || 9999}
                      value={item.qty}
                      onChange={(e) =>
                        handleFieldChange(index, "qty", Number(e.target.value))
                      }
                      className="mt-2"
                      data-testid={`input-sale-qty-${index}`}
                    />
                    {selectedProduct && (
                      <p className="text-xs text-muted-foreground mt-1">
                        المتوفر: {selectedProduct.qty}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label>سعر القطعة</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.price}
                      onChange={(e) =>
                        handleFieldChange(index, "price", Number(e.target.value))
                      }
                      className="mt-2"
                      data-testid={`input-sale-price-${index}`}
                    />
                  </div>

                  <div>
                    <Label>خصم (د.ع)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={item.discount}
                      onChange={(e) =>
                        handleFieldChange(index, "discount", Number(e.target.value))
                      }
                      className="mt-2"
                      data-testid={`input-sale-discount-${index}`}
                    />
                  </div>

                  <div>
                    <Label>الإجمالي</Label>
                    <div className="mt-2 p-2 bg-muted rounded-md font-bold text-primary" data-testid={`text-sale-total-${index}`}>
                      {(item.price * item.qty - item.discount).toLocaleString()} د.ع
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t">
                  <div className="col-span-2 md:col-span-1">
                    <Label>هدية (اختياري)</Label>
                    <Select
                      value={item.giftProductId || "none"}
                      onValueChange={(value) =>
                        handleFieldChange(index, "giftProductId", value === "none" ? "" : value)
                      }
                    >
                      <SelectTrigger className="mt-2" data-testid={`select-sale-gift-${index}`}>
                        <SelectValue placeholder="بدون هدية" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">بدون هدية</SelectItem>
                        {products.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {item.giftProductId && item.giftProductId !== "none" && (
                    <div>
                      <Label>كمية الهدية</Label>
                      <Input
                        type="number"
                        min="0"
                        value={item.giftQty}
                        onChange={(e) =>
                          handleFieldChange(index, "giftQty", Number(e.target.value))
                        }
                        className="mt-2"
                        data-testid={`input-sale-gift-qty-${index}`}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <Button
            type="button"
            variant="outline"
            onClick={handleAddItem}
            className="w-full gap-2"
            data-testid="button-add-sale-item"
          >
            <Plus className="w-4 h-4" />
            إضافة منتج آخر
          </Button>

          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              className="flex-1"
              disabled={mutation.isPending}
              data-testid="button-save-sale"
            >
              {mutation.isPending ? "جاري الحفظ..." : "حفظ"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending}
              data-testid="button-cancel-sale"
            >
              إلغاء
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
