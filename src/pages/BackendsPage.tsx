import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AccountsPage from "@/pages/AccountsPage";
import RoutingPage from "@/pages/RoutingPage";
import { SharedAccountsTab } from "@/components/accounts/SharedAccountsTab";

export default function BackendsPage(): React.ReactElement {
  const [tab, setTab] = useState("accounts");

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">代理 / 提供商管理</p>
        <h2 className="text-2xl font-semibold">提供商管理</h2>
        <p className="text-sm text-muted-foreground">管理 AI 提供商账号和路由规则。</p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="accounts">账号列表</TabsTrigger>
          <TabsTrigger value="routing">路由规则</TabsTrigger>
          <TabsTrigger value="shared">共享账号</TabsTrigger>
        </TabsList>
        <TabsContent value="accounts" className="mt-4">
          <AccountsPage embedded />
        </TabsContent>
        <TabsContent value="routing" className="mt-4">
          <RoutingPage embedded />
        </TabsContent>
        <TabsContent value="shared" className="mt-4">
          <SharedAccountsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
