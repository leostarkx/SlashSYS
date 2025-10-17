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
import type { Product, BundleItem } from "@shared/schema";

interface BundleModalProps {
  onClose: () => void;
}

export function BundleModal({ onClose }: BundleModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [bundlePrice, setBundlePrice] = useState(0);
  const [items, setItems] = useState<BundleItem[]>([{ productId: "", qty: 1 }]);

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const mutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/bundles", {
        name,
        items: JSON.stringify(items),
        bundlePrice,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bundles"] });
      toast({ title: "تم إضافة البكج بنجاح!" });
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

  const handleAddItem = () => {
    setItems([...items, { productId: "", qty: 1 }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleItemChange = (
    index: number,
    field: keyof BundleItem,
    value: string | number
  ) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || bundlePrice <= 0 || items.length === 0) {
      toast({
        title: "بيانات غير صحيحة",
        description: "يرجى إدخال جميع البيانات المطلوبة",
        variant: "destructive",
      });
      return;
    }

    for (const item of items) {
      if (!item.productId || item.qty < 1) {
        toast({
          title: "بيانات غير صحيحة",
          description: "يرجى اختيار المنتجات والكميات بشكل صحيح",
          variant: "destructive",
        });
        return;
      }
    }

    mutation.mutate();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">إضافة بكج جديد</DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-4 top-4"
            onClick={onClose}
            data-testid="button-close-bundle-modal"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="bundle-name">اسم البكج</Label>
            <Input
              id="bundle-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: عرض رمضان"
              className="mt-2"
              data-testid="input-bundle-name"
            />
          </div>

          <div>
            <Label className="mb-2 block">المنتجات داخل البكج</Label>
            <div className="space-y-3">
              {items.map((item, index) => (
                <div key={index} className="flex gap-2 items-start">
                  <div className="flex-1">
                    <Select
                      value={item.productId}
                      onValueChange={(value) =>
                        handleItemChange(index, "productId", value)
                      }
                    >
                      <SelectTrigger data-testid={`select-bundle-product-${index}`}>
                        <SelectValue placeholder="اختر المنتج" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} (متوفر: {p.qty})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Input
                    type="number"
                    min="1"
                    value={item.qty}
                    onChange={(e) =>
                      handleItemChange(index, "qty", Number(e.target.value))
                    }
                    placeholder="الكمية"
                    className="w-24"
                    data-testid={`input-bundle-item-qty-${index}`}
                  />

                  {items.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveItem(index)}
                      data-testid={`button-remove-bundle-item-${index}`}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleAddItem}
              className="w-full mt-3 gap-2"
              data-testid="button-add-bundle-item"
            >
              <Plus className="w-4 h-4" />
              إضافة منتج
            </Button>
          </div>

          <div>
            <Label htmlFor="bundle-price">سعر البكج</Label>
            <Input
              id="bundle-price"
              type="number"
              min="0"
              step="0.01"
              value={bundlePrice}
              onChange={(e) => setBundlePrice(Number(e.target.value))}
              className="mt-2"
              data-testid="input-bundle-price"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              className="flex-1"
              disabled={mutation.isPending}
              data-testid="button-save-bundle"
            >
              {mutation.isPending ? "جاري الحفظ..." : "حفظ"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending}
              data-testid="button-cancel-bundle"
            >
              إلغاء
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
