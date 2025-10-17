import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Search, DollarSign, Edit, AlertTriangle, Calendar, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProductModal } from "@/components/ProductModal";
import { AddDamagedModal } from "@/components/AddDamagedModal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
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
import type { Product } from "@shared/schema";

export function ProductsSection() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [damagedProductId, setDamagedProductId] = useState<string | null>(null);
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  
  const isOwner = user?.role === "صاحب";

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: inventoryCost = { total: 0 } } = useQuery<{ total: number }>({
    queryKey: ["/api/inventory/cost"],
  });

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const lowStockProducts = filteredProducts.filter((p) => p.qty <= p.minAlert);

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setShowProductModal(true);
  };

  const handleAddNew = () => {
    setSelectedProduct(null);
    setShowProductModal(true);
  };

  const handleAddDamaged = (productId: string) => {
    setDamagedProductId(productId);
  };

  const deleteMutation = useMutation({
    mutationFn: async (productId: string) => {
      const res = await apiRequest("DELETE", `/api/products/${productId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory/cost"] });
      toast({
        title: "تم حذف المنتج بنجاح",
        variant: "default",
      });
      setDeleteProductId(null);
    },
    onError: () => {
      toast({
        title: "فشل حذف المنتج",
        description: "حدث خطأ أثناء محاولة حذف المنتج",
        variant: "destructive",
      });
    },
  });

  const handleDelete = (productId: string) => {
    setDeleteProductId(productId);
  };

  const confirmDelete = () => {
    if (deleteProductId) {
      deleteMutation.mutate(deleteProductId);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="h-48 bg-muted" />
            <CardContent className="space-y-3 p-4">
              <div className="h-4 bg-muted rounded" />
              <div className="h-4 bg-muted rounded w-2/3" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <>
      <Card className="shadow-md">
        <CardHeader className="space-y-0 pb-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="relative w-full md:w-96">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="بحث عن بضاعة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
                data-testid="input-search-products"
              />
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              {isOwner && (
                <Button
                  onClick={handleAddNew}
                  className="gap-2 flex-1 md:flex-none"
                  data-testid="button-add-product"
                >
                  <Plus className="w-4 h-4" />
                  إضافة بضاعة
                </Button>
              )}
              
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <DollarSign className="w-5 h-5" />
                <span data-testid="text-inventory-total">
                  {inventoryCost.total.toLocaleString()} د.ع
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground mt-3">
            <span data-testid="text-product-count">
              عدد البضائع: {filteredProducts.length}
            </span>
          </div>
        </CardHeader>
      </Card>

      {/* Low Stock Alert */}
      {lowStockProducts.length > 0 && (
        <Card className="border-destructive bg-destructive/5 shadow-md animate-fade-in">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-destructive mb-2">
                  هناك بضائع منخفضة المخزون:
                </p>
                <div className="flex flex-wrap gap-2">
                  {lowStockProducts.map((p) => (
                    <Badge key={p.id} variant="destructive" data-testid={`badge-low-stock-${p.id}`}>
                      {p.name} ({p.qty})
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map((product) => {
          const profit = Number(product.salePrice) - Number(product.costPrice);
          const totalCost = Number(product.costPrice) * product.qty;

          return (
            <Card key={product.id} className="hover-elevate overflow-hidden group shadow-md" data-testid={`card-product-${product.id}`}>
              <div className="relative h-48 overflow-hidden bg-muted">
                <img
                  src={product.img || "https://via.placeholder.com/200"}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                />
                <Badge
                  variant={product.status === "بالمخزن" ? "default" : "secondary"}
                  className="absolute top-2 right-2"
                  data-testid={`badge-product-status-${product.id}`}
                >
                  {product.status}
                </Badge>
                {product.status === "قيد التوصيل" && product.expectedArrival && (
                  <div className="absolute bottom-2 right-2 left-2 bg-background/90 backdrop-blur-sm rounded-md p-2 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium" data-testid={`text-expected-arrival-${product.id}`}>
                      متوقع: {new Date(product.expectedArrival).toLocaleDateString('ar-EG')}
                    </span>
                  </div>
                )}
              </div>

              <CardContent className="p-4 space-y-2">
                <h3 className="font-bold text-lg line-clamp-2" data-testid={`text-product-name-${product.id}`}>{product.name}</h3>
                
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-muted-foreground">الكمية</p>
                    <p className="font-semibold" data-testid={`text-product-qty-${product.id}`}>{product.qty}</p>
                  </div>
                  {isOwner && (
                    <div>
                      <p className="text-muted-foreground">السعر الأصلي</p>
                      <p className="font-semibold" data-testid={`text-product-cost-${product.id}`}>{Number(product.costPrice)} د.ع</p>
                    </div>
                  )}
                  <div>
                    <p className="text-muted-foreground">سعر البيع</p>
                    <p className="font-semibold" data-testid={`text-product-sale-${product.id}`}>{Number(product.salePrice)} د.ع</p>
                  </div>
                  {isOwner && (
                    <div>
                      <p className="text-muted-foreground">ربح القطعة</p>
                      <p className={`font-bold ${profit >= 0 ? "text-green-600" : "text-red-600"}`} data-testid={`text-product-profit-${product.id}`}>
                        {profit.toFixed(2)} د.ع
                      </p>
                    </div>
                  )}
                </div>

                {isOwner && (
                  <div className="pt-2 border-t">
                    <p className="text-xs text-muted-foreground">إجمالي القيمة</p>
                    <p className="font-bold text-primary" data-testid={`text-product-total-cost-${product.id}`}>{totalCost.toLocaleString()} د.ع</p>
                  </div>
                )}
              </CardContent>

              <CardFooter className="p-4 pt-0 flex gap-2 flex-wrap">
                {isOwner && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(product)}
                    className="flex-1"
                    data-testid={`button-edit-product-${product.id}`}
                  >
                    <Edit className="w-3 h-3 ml-1" />
                    تعديل
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddDamaged(product.id)}
                  className="flex-1"
                  data-testid={`button-add-damaged-${product.id}`}
                >
                  <AlertTriangle className="w-3 h-3 ml-1" />
                  قطعة تالفة
                </Button>
                {isOwner && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(product.id)}
                    className="flex-1"
                    data-testid={`button-delete-product-${product.id}`}
                  >
                    <Trash2 className="w-3 h-3 ml-1" />
                    حذف
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <Card className="shadow-md">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold mb-2">لا توجد بضائع</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery ? "لم يتم العثور على نتائج للبحث" : isOwner ? "ابدأ بإضافة بضاعة جديدة" : "لا توجد بضائع متوفرة"}
            </p>
            {!searchQuery && isOwner && (
              <Button onClick={handleAddNew} data-testid="button-add-first-product">
                <Plus className="w-4 h-4 ml-1" />
                إضافة بضاعة
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {showProductModal && (
        <ProductModal
          product={selectedProduct}
          onClose={() => {
            setShowProductModal(false);
            setSelectedProduct(null);
          }}
        />
      )}

      {damagedProductId && (
        <AddDamagedModal
          productId={damagedProductId}
          onClose={() => setDamagedProductId(null)}
        />
      )}

      <AlertDialog open={!!deleteProductId} onOpenChange={(open) => !open && setDeleteProductId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف هذا المنتج؟ لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">إلغاء</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
