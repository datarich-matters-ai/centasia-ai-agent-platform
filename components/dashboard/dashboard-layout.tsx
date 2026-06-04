import type React from "react"
import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { LayoutDashboard, TrendingUp, FileText, BarChart3, Package, Users, LogOut, Menu, X, Globe, Activity, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useLanguage } from "@/contexts/language-context"

const navigationKeys = [
  { key: "nav.executive_summary", href: "/dashboard", icon: LayoutDashboard, children: [
    { key: "nav.trendline", href: "/dashboard/trendline", icon: Activity },
  ]},
  { key: "nav.sales", href: "/dashboard/sales", icon: TrendingUp },
  { key: "nav.balance_sheet", href: "/dashboard/balance-sheet", icon: FileText },
  { key: "nav.profit_loss", href: "/dashboard/profit-loss", icon: BarChart3 },
  { key: "nav.inventory_aging", href: "/dashboard/inventory-aging", icon: Package },
  { key: "nav.ar_aging", href: "/dashboard/ar-aging", icon: Users },
  { key: "nav.export", href: "/dashboard/export", icon: Download },
]

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { language, setLanguage, t } = useLanguage()

  const handleLogout = () => {
    navigate("/login")
  }

  const toggleLanguage = () => {
    setLanguage(language === "en" ? "th" : "en")
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar for desktop */}
      <aside className="hidden md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
        <div className="flex flex-col flex-grow bg-sidebar border-r border-sidebar-border overflow-y-auto">
          {/* Logo */}
          <div className="flex items-center gap-3 px-6 py-6 border-b border-sidebar-border">
            <div className="relative w-10 h-10">
              <img src="/logo-centasia.png" alt="CENTASIA" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-sidebar-foreground">{t("system.name")}</h1>
              <p className="text-xs text-sidebar-foreground/60">{t("system.subtitle")}</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1">
            {navigationKeys.map((item) => {
              const isActive = pathname === item.href
              const hasActiveChild = item.children?.some(c => pathname === c.href)
              return (
                <div key={item.key}>
                  <Link
                    to={item.href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {t(item.key)}
                  </Link>
                  {item.children && (isActive || hasActiveChild) && (
                    <div className="ml-6 mt-1 space-y-0.5 border-l-2 border-sidebar-border pl-3">
                      {item.children.map((child) => {
                        const isChildActive = pathname === child.href
                        return (
                          <Link
                            key={child.key}
                            to={child.href}
                            className={cn(
                              "flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors",
                              isChildActive
                                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                : "text-sidebar-foreground/60 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground",
                            )}
                          >
                            <child.icon className="h-4 w-4" />
                            {t(child.key)}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          {/* User Profile */}
          <div className="p-4 border-t border-sidebar-border">
            <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-sidebar-accent/50">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary text-primary-foreground">AD</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">{t("common.admin")}</p>
                <p className="text-xs text-sidebar-foreground/60 truncate">admin@centasia.com</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                className="text-sidebar-foreground/70 hover:text-sidebar-foreground"
                title={t("common.logout")}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="fixed inset-y-0 left-0 w-64 bg-sidebar border-r border-sidebar-border">
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between px-6 py-6 border-b border-sidebar-border">
                <div className="flex items-center gap-3">
                  <div className="relative w-10 h-10">
                    <img src="/logo-centasia.png" alt="CENTASIA" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h1 className="text-lg font-bold text-sidebar-foreground">{t("system.name")}</h1>
                    <p className="text-xs text-sidebar-foreground/60">{t("system.subtitle")}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSidebarOpen(false)}
                  className="text-sidebar-foreground"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
                {navigationKeys.map((item) => {
                  const isActive = pathname === item.href
                  const hasActiveChild = item.children?.some(c => pathname === c.href)
                  return (
                    <div key={item.key}>
                      <Link
                        to={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={cn(
                          "flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors",
                          isActive
                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                            : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
                        )}
                      >
                        <item.icon className="h-5 w-5" />
                        {t(item.key)}
                      </Link>
                      {item.children && (isActive || hasActiveChild) && (
                        <div className="ml-6 mt-1 space-y-0.5 border-l-2 border-sidebar-border pl-3">
                          {item.children.map((child) => {
                            const isChildActive = pathname === child.href
                            return (
                              <Link
                                key={child.key}
                                to={child.href}
                                onClick={() => setSidebarOpen(false)}
                                className={cn(
                                  "flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors",
                                  isChildActive
                                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                    : "text-sidebar-foreground/60 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground",
                                )}
                              >
                                <child.icon className="h-4 w-4" />
                                {t(child.key)}
                              </Link>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </nav>

              <div className="p-4 border-t border-sidebar-border">
                <Button
                  variant="outline"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 bg-transparent"
                >
                  <LogOut className="h-4 w-4" />
                  {t("common.logout")}
                </Button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="md:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-40 bg-card border-b border-border backdrop-blur-sm">
          <div className="flex items-center justify-between px-6 py-4">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {new Date().toLocaleDateString(language === "en" ? "en-US" : "th-TH", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
              {/* Language Toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={toggleLanguage}
                className="flex items-center gap-2 bg-transparent"
              >
                <Globe className="h-4 w-4" />
                <span className="font-medium">{language === "en" ? "EN" : "TH"}</span>
              </Button>
              {/* Currency Unit */}
              <span className="text-sm font-medium text-muted-foreground border rounded-md px-3 py-1.5">
                Baht
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}
