import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent } from "@/components/ui/card"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "@/contexts/language-context"

export function LoginForm() {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    navigate("/dashboard")
  }

  return (
    <Card className="bg-white/95 border-slate-200 backdrop-blur-sm shadow-2xl">
      <CardContent className="p-8">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative w-32 h-32 mb-4">
            <img src="/logo-centasia.png" alt="CENTASIA Logo" className="w-full h-full object-contain" />
          </div>
          <h2 className="text-slate-600 text-sm font-light tracking-wide">Report Management System</h2>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="username" className="text-slate-700 text-sm font-medium">
              {language === "th" ? "ชื่อผู้ใช้" : "Username"}
            </Label>
            <Input
              id="username"
              type="text"
              placeholder={language === "th" ? "กรอกชื่อผู้ใช้ของคุณ" : "Enter your username"}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-blue-500/20"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-slate-700 text-sm font-medium">
              {language === "th" ? "รหัสผ่าน" : "Password"}
            </Label>
            <Input
              id="password"
              type="password"
              placeholder={language === "th" ? "กรอกรหัสผ่านของคุณ" : "Enter your password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-blue-500/20"
              required
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="remember"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked as boolean)}
              className="border-slate-400 data-[state=checked]:bg-purple-600 data-[state=checked]:border-purple-600"
            />
            <Label htmlFor="remember" className="text-sm text-slate-600 cursor-pointer">
              {language === "th" ? "จดจำการเข้าสู่ระบบ" : "Remember me"}
            </Label>
          </div>

          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-medium py-3 rounded-lg shadow-lg shadow-purple-500/30 transition-all"
          >
            {language === "th" ? "เข้าสู่ระบบ" : "Sign In"}
          </Button>
        </form>

        {/* Copyright */}
        <div className="mt-8 text-center">
          <p className="text-xs text-slate-500">© 2025 Centasia. All rights reserved.</p>
        </div>
      </CardContent>
    </Card>
  )
}
