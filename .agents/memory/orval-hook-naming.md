---
name: Orval generated hook naming conventions
description: How Orval names query keys and hooks in this project
---

# Orval Hook Naming Conventions

**Query key getters**: Named `get*QueryKey(...)` — NOT `use*QueryKey`. Example:
- ✅ `getGetCartQueryKey()` 
- ❌ `useGetCartQueryKey()`
- ✅ `getListProductsQueryKey(params?)`
- ❌ `useListProductsQueryKey()`

**Why:** Orval generates query keys as plain functions (not hooks) since they don't call React hooks internally.

**How to apply:** When calling `queryClient.invalidateQueries({ queryKey: ... })`, always use `get*QueryKey()`.

**Hook options for queries without params**: When passing `enabled` to hooks like `useGetCart`, `useListAddresses`, you must also include `queryKey`:
```ts
useGetCart({ query: { queryKey: getGetCartQueryKey(), enabled: isAuthenticated } })
```

**Hooks with params as first arg**: `useListProducts`, `useListOrders`, `useListAllOrders` take params as first arg and options as second arg:
```ts
useListProducts({ limit: 4, panel: "showcase" })  // params only
useListOrders()  // no params needed
```

**Mutation variables format**: `useGenerateInvoice` mutation takes `{ orderId: number }` as variables.
