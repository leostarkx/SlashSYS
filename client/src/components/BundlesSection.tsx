import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, ShoppingCart, Undo, Gift } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BundleModal } from "@/components/BundleModal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Bundle, Product } from "@shared/schema";

export function BundlesSection() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showBundleModal, setShowBundleModal] = useState(false);

  const { data: bundles = [], isLoading } = useQuery<Bundle[]>({
    queryKey: ["/api/bundles"],
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/bundles/${id}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bundles"] });
      toast({ title: "تم حذف البكج بنجاح" });
    },
  });

  const sellMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("POST", `/api/bundles/${id}/sell`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bundles"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/weekly-profit"] });
      toast({ title: "تم بيع البكج بنجاح!" });
    },
    onError: (error: any) => {
      toast({
        title: "فشل بيع البكج",
        description: error.message || "الكمية غير كافية في المخزون",
        variant: "destructive",
      });
    },
  });

  const returnMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("POST", `/api/bundles/${id}/return`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/weekly-profit"] });
      toast({ title: "تم استرجاع البكج بنجاح!" });
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("هل تريد حذف هذا البكج؟")) {
      deleteMutation.mutate(id);
    }
  };

  const handleSell = (id: string) => {
    if (confirm("هل تريد بيع هذا البكج؟")) {
      sellMutation.mutate(id);
    }
  };

  const handleReturn = (id: string) => {
    if (confirm("هل تريد استرجاع هذا البكج؟ سيتم إعادة الكميات للمخزون.")) {
      returnMutation.mutate(id);
    }
  };

  const getProductName = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    return product?.name || "غير معروف";
  };

  const parseBundleItems = (items: string) => {
    try {
      return JSON.parse(items);
    } catch {
      return [];
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="h-24 bg-muted" />
            <CardContent className="h-32 bg-muted/50" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <>
      <Card className="shadow-md">
        <CardHeader className="space-y-0 pb-4">
          <div className="flex justify-between items-center">
            <CardTitle className="text-xl flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              إدارة البكجات والعروض
            </CardTitle>
            <Button
              onClick={() => setShowBundleModal(true)}
              className="gap-2"
              data-testid="button-add-bundle"
            >
              <Plus className="w-4 h-4" />
              إضافة بكج جديد
            </Button>
          </div>
        </CardHeader>
      </Card>

      {bundles.length === 0 ? (
        <Card className="shadow-md">
          <CardContent className="p-12 text-center">
            <Gift className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-semibold mb-2">لا توجد بكجات</h3>
            <p className="text-muted-foreground mb-4">
              أنشئ بكجات وعروض لزيادة المبيعات
            </p>
            <Button onClick={() => setShowBundleModal(true)} data-testid="button-add-first-bundle">
              <Plus className="w-4 h-4 ml-1" />
              إضافة بكج جديد
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bundles.map((bundle) => {
            const items = parseBundleItems(bundle.items);
            return (
              <Card key={bundle.id} className="hover-elevate shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Gift className="w-5 h-5 text-primary" />
                    {bundle.name}
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">يتضمن:</p>
                    <div className="space-y-1">
                      {items.map((item: any, idx: number) => (
                        <div
                          key={idx}
                          className="text-sm bg-muted/50 p-2 rounded-md flex justify-between"
                        >
                          <span>{getProductName(item.productId)}</span>
                          <span className="font-semibold">× {item.qty}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t">
                    <p className="text-sm text-muted-foreground">سعر البكج</p>
                    <p className="text-2xl font-bold text-primary">
                      {Number(bundle.bundlePrice).toLocaleString()} د.ع
                    </p>
                  </div>
                </CardContent>

                <CardFooter className="flex gap-2 flex-wrap">
                  <Button
                    size="sm"
                    className="flex-1 gap-1"
                    onClick={() => handleSell(bundle.id)}
                    disabled={sellMutation.isPending}
                    data-testid={`button-sell-bundle-${bundle.id}`}
                  >
                    <ShoppingCart className="w-3 h-3" />
                    بيع
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 gap-1"
                    onClick={() => handleReturn(bundle.id)}
                    disabled={returnMutation.isPending}
                    data-testid={`button-return-bundle-${bundle.id}`}
                  >
                    <Undo className="w-3 h-3" />
                    استرجاع
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(bundle.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-bundle-${bundle.id}`}
                  >
                    <Trash2 className="w-3 h-3" />
                    حذف
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {showBundleModal && <BundleModal onClose={() => setShowBundleModal(false)} />}
    </>
  );
}
