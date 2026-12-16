import Products from "@/services/app/page/products";

export default function Page({ searchParams }: PageProps<"/products">) {
  return <Products searchParams={searchParams} />;
}
