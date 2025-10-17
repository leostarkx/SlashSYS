import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Upload, Image as ImageIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertProductSchema, type Product, type InsertProduct } from "@shared/schema";

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductModal({ product, onClose }: ProductModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [imagePreview, setImagePreview] = useState<string>("");
  const [profitPerUnit, setProfitPerUnit] = useState(0);

  const form = useForm<InsertProduct>({
    resolver: zodResolver(insertProductSchema),
    defaultValues: product
      ? {
          name: product.name,
          qty: product.qty,
          costPrice: Number(product.costPrice),
          salePrice: Number(product.salePrice),
          img: product.img || undefined,
          status: product.status,
          minAlert: product.minAlert,
          expectedArrival: product.expectedArrival || undefined,
        }
      : {
          name: "",
          qty: 0,
          costPrice: 0,
          salePrice: 0,
          img: "https://via.placeholder.com/200",
          status: "بالمخزن",
          minAlert: 50,
          expectedArrival: undefined,
        },
  });

  useEffect(() => {
    if (product?.img) {
      setImagePreview(product.img);
    }
  }, [product]);

  // Calculate profit when prices change
  useEffect(() => {
    const subscription = form.watch((value) => {
      const cost = value.costPrice || 0;
      const sale = value.salePrice || 0;
      setProfitPerUnit(sale - cost);
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const mutation = useMutation({
    mutationFn: async (data: InsertProduct) => {
      if (product) {
        return apiRequest("PATCH", `/api/products/${product.id}`, data);
      } else {
        return apiRequest("POST", "/api/products", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory/cost"] });
      toast({
        title: product ? "تم تعديل البضاعة بنجاح" : "تم إضافة البضاعة بنجاح",
        variant: "default",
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

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setImagePreview(result);
        form.setValue("img", result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageUrlChange = (url: string) => {
    setImagePreview(url);
    form.setValue("img", url);
  };

  const onSubmit = (data: InsertProduct) => {
    mutation.mutate(data);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {product ? "تعديل البضاعة" : "إضافة بضاعة جديدة"}
          </DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-4 top-4"
            onClick={onClose}
            data-testid="button-close-modal"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>اسم البضاعة</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="مثال: شاي أزرق - عبوة صغيرة"
                      data-testid="input-product-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="qty"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الكمية</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="number"
                        min="0"
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        data-testid="input-product-qty"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="minAlert"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>حد التنبيه</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="number"
                        min="0"
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        data-testid="input-product-min-alert"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="costPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>السعر الأصلي (سعر الشراء)</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="السعر الذي اشتريت به"
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        data-testid="input-product-cost-price"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="salePrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>سعر البيع</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="السعر الذي ستبيع به"
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        data-testid="input-product-sale-price"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Profit Display */}
            <div className="p-3 rounded-md border bg-card">
              <div className="text-sm text-muted-foreground mb-1">
                الربح المتوقع للقطعة الواحدة
              </div>
              <div
                className={`text-lg font-bold ${
                  profitPerUnit >= 0 ? "text-green-600" : "text-red-600"
                }`}
                data-testid="text-profit-per-unit"
              >
                {profitPerUnit.toFixed(2)} د.ع
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>حالة البضاعة</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-product-status">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="بالمخزن">بالمخزن</SelectItem>
                        <SelectItem value="قيد التوصيل">قيد التوصيل</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.watch("status") === "قيد التوصيل" && (
                <FormField
                  control={form.control}
                  name="expectedArrival"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>تاريخ الوصول المتوقع</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="date"
                          data-testid="input-expected-arrival"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {/* Image Upload */}
            <div className="space-y-3">
              <FormLabel>صورة البضاعة</FormLabel>
              
              <div className="flex gap-2">
                <Input
                  value={form.watch("img") || ""}
                  onChange={(e) => handleImageUrlChange(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="flex-1"
                  data-testid="input-product-img-url"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById("file-upload")?.click()}
                  data-testid="button-upload-image"
                >
                  <Upload className="w-4 h-4 ml-1" />
                  رفع
                </Button>
                <input
                  id="file-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </div>

              {imagePreview && (
                <div className="relative w-32 h-32 rounded-lg overflow-hidden border">
                  <img
                    src={imagePreview}
                    alt="معاينة"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {!imagePreview && (
                <div className="w-32 h-32 rounded-lg border border-dashed flex items-center justify-center bg-muted">
                  <ImageIcon className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                className="flex-1"
                disabled={mutation.isPending}
                data-testid="button-save-product"
              >
                {mutation.isPending ? "جاري الحفظ..." : "حفظ"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={mutation.isPending}
                data-testid="button-cancel-product"
              >
                إلغاء
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
