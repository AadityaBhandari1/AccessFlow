"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2, Edit, ChevronDown, AlertCircle, CheckCircle, Users } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface AdminPanelProps {
  token: string
}

interface User {
  id: string
  email: string
  name: string
  role: "admin" | "editor" | "viewer"
  createdAt: string
}

interface Role {
  id: string
  name: string
  permissions: string[]
  userCount: number
  createdAt: string
}

export default function AdminPanel({ token }: AdminPanelProps) {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showUserForm, setShowUserForm] = useState(false)
  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    email: "",
    name: "",
    password: "",
    role: "viewer" as "admin" | "editor" | "viewer",
  })

  const [roles, setRoles] = useState<Role[]>([])
  const [loadingPermissions, setLoadingPermissions] = useState(true)

  useEffect(() => {
    fetchUsers()
    fetchPermissionMatrix()
  }, [])

  const fetchUsers = async () => {
    try {
      const response = await fetch("/api/admin/users", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users)
      }
    } catch (error) {
      setErrorMessage("Failed to fetch users")
    } finally {
      setLoading(false)
    }
  }

  const fetchPermissionMatrix = async () => {
    try {
      const response = await fetch("/api/permissions/matrix", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        // Transform API response to role format
        const transformedRoles: Role[] = data.roles.map((roleName: string) => ({
          id: roleName,
          name: roleName.charAt(0).toUpperCase() + roleName.slice(1),
          permissions: data.matrix[roleName].map((p: any) => p.name),
          userCount: users.filter((u) => u.role === roleName).length,
          createdAt: "2024-01-01",
        }))
        setRoles(transformedRoles)
      }
    } catch (error) {
      console.error("Failed to fetch permission matrix")
    } finally {
      setLoadingPermissions(false)
    }
  }

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        const data = await response.json()
        setUsers([...users, data.user])
        setFormData({ email: "", name: "", password: "", role: "viewer" })
        setShowUserForm(false)
        setSuccessMessage("User created successfully")
        setTimeout(() => setSuccessMessage(null), 3000)
        fetchPermissionMatrix()
      } else {
        setErrorMessage("Failed to create user")
      }
    } catch (error) {
      setErrorMessage("An error occurred while creating user")
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (window.confirm("Are you sure you want to delete this user?")) {
      try {
        const response = await fetch(`/api/admin/users/${userId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        })

        if (response.ok) {
          setUsers(users.filter((u) => u.id !== userId))
          setSuccessMessage("User deleted successfully")
          setTimeout(() => setSuccessMessage(null), 3000)
          fetchPermissionMatrix()
        } else {
          const data = await response.json()
          setErrorMessage(data.message || "Failed to delete user")
        }
      } catch (error) {
        setErrorMessage("An error occurred while deleting user")
      }
    }
  }

  const handleUpdateUser = async (userId: string, updatedData: Partial<User>) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedData),
      })

      if (response.ok) {
        const data = await response.json()
        setUsers(users.map((u) => (u.id === userId ? data.user : u)))
        setSuccessMessage("User updated successfully")
        setTimeout(() => setSuccessMessage(null), 3000)
        fetchPermissionMatrix()
      } else {
        setErrorMessage("Failed to update user")
      }
    } catch (error) {
      setErrorMessage("An error occurred while updating user")
    }
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin":
        return "destructive"
      case "editor":
        return "default"
      default:
        return "secondary"
    }
  }

  const getRoleBgColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-500/10"
      case "editor":
        return "bg-blue-500/10"
      case "viewer":
        return "bg-green-500/10"
      default:
        return "bg-gray-500/10"
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-800 via-blue-600 to-purple-600 bg-clip-text text-transparent">
            Admin Dashboard
          </h1>
          <p className="text-slate-600 mt-2 font-medium">Manage users, roles, and permissions</p>
        </div>
      </div>

      {successMessage && (
        <Alert className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 shadow-sm rounded-xl animate-in slide-in-from-top-2 duration-300">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700 font-medium">{successMessage}</AlertDescription>
        </Alert>
      )}

      {errorMessage && (
        <Alert className="bg-gradient-to-r from-red-50 to-rose-50 border-red-200 shadow-sm rounded-xl animate-in slide-in-from-top-2 duration-300">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700 font-medium">{errorMessage}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
        <Card className="bg-white border-gray-200 hover:border-blue-200 transition-all duration-300 rounded-lg group">
          <CardContent className="pt-6 pb-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-slate-800">
                  {users.length}
                </div>
                <div className="text-sm text-slate-600 mt-1 font-medium">Total Users</div>
              </div>
              <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200 hover:border-purple-200 transition-all duration-300 rounded-lg group">
          <CardContent className="pt-6 pb-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-slate-800">
                  {roles.length}
                </div>
                <div className="text-sm text-slate-600 mt-1 font-medium">Active Roles</div>
              </div>
              <div className="w-12 h-12 rounded-lg bg-purple-50 flex items-center justify-center group-hover:bg-purple-100 transition-colors">
                <span className="text-2xl">🧩</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200 hover:border-green-200 transition-all duration-300 rounded-lg group">
          <CardContent className="pt-6 pb-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-slate-800">
                  {users.filter((u) => u.role === "admin").length}
                </div>
                <div className="text-sm text-slate-600 mt-1 font-medium">Administrators</div>
              </div>
              <div className="w-12 h-12 rounded-lg bg-green-50 flex items-center justify-center group-hover:bg-green-100 transition-colors">
                <span className="text-2xl">🛡️</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Divider */}
      <div className="border-t border-gray-200 my-2"></div>

      <Card className="bg-white border-gray-200 transition-all duration-300 rounded-lg animate-in fade-in slide-in-from-bottom-3 duration-700">
        <CardHeader className="flex flex-row items-center justify-between border-b border-gray-200 pb-4">
          <div>
            <CardTitle className="text-lg font-semibold text-slate-800">User Management</CardTitle>
            <CardDescription className="text-slate-600 mt-1 text-sm">Create and manage system users</CardDescription>
          </div>
          <Button 
            onClick={() => setShowUserForm(!showUserForm)} 
            className="gap-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-all"
          >
            <Plus className="w-4 h-4" />
            Add User
          </Button>
        </CardHeader>

        {showUserForm && (
          <CardContent className="border-t border-gray-200 pt-6 bg-gray-50">
            <form onSubmit={handleAddUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">Name</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="John Doe"
                    className="mt-1.5 rounded-lg border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Email</label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="john@example.com"
                    className="mt-1.5 rounded-lg border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">Password</label>
                  <Input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="mt-1.5 rounded-lg border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        role: e.target.value as "admin" | "editor" | "viewer",
                      })
                    }
                    className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-lg bg-white text-slate-700 text-sm font-medium focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                    required
                  >
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 rounded-lg">
                  Create User
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowUserForm(false)} className="rounded-lg border-gray-300 hover:bg-gray-50">
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        )}

        <CardContent className="pt-6">
          {loading ? (
            <div className="text-center py-12 text-slate-500">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-slate-300 border-t-blue-600 mb-2"></div>
              <p className="text-sm font-medium">Loading users...</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-200 bg-gray-50/50">
                    <TableHead className="font-semibold text-slate-700">Name</TableHead>
                    <TableHead className="font-semibold text-slate-700">Email</TableHead>
                    <TableHead className="font-semibold text-slate-700">Role</TableHead>
                    <TableHead className="font-semibold text-slate-700">Created</TableHead>
                    <TableHead className="text-right font-semibold text-slate-700">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user, index) => (
                    <TableRow 
                      key={user.id} 
                      className={`border-gray-100 hover:bg-gray-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}
                    >
                      <TableCell className="font-semibold text-slate-800">{user.name}</TableCell>
                      <TableCell className="text-slate-600">{user.email}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={getRoleBadgeVariant(user.role)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                            user.role === 'admin' 
                              ? 'bg-red-50 text-red-700 border border-red-200' 
                              : user.role === 'editor'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-green-50 text-green-700 border border-green-200'
                          }`}
                        >
                          {user.role.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-slate-500 font-medium">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-all"
                            disabled
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleDeleteUser(user.id)}
                            className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600 rounded-lg transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Divider */}
      <div className="border-t border-gray-200 my-2"></div>

      <Card className="bg-white border-gray-200 transition-all duration-300 rounded-lg animate-in fade-in slide-in-from-bottom-4 duration-900">
        <CardHeader className="border-b border-gray-200 pb-4">
          <CardTitle className="text-lg font-semibold text-slate-800">Role Management</CardTitle>
          <CardDescription className="text-slate-600 mt-1 text-sm">Configure roles and their permissions</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {loadingPermissions ? (
            <div className="text-center py-12 text-slate-500">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-slate-300 border-t-purple-600 mb-2"></div>
              <p className="text-sm font-medium">Loading roles...</p>
            </div>
          ) : (
            <div className="space-y-3">
              {roles.map((role, index) => (
                <div
                  key={role.id}
                  className={`p-4 rounded-lg border transition-all duration-300 space-y-3 ${
                    role.id === 'admin' 
                      ? 'border-red-200 bg-red-50/30' 
                      : role.id === 'editor'
                      ? 'border-blue-200 bg-blue-50/30'
                      : 'border-green-200 bg-green-50/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-slate-800">{role.name}</h4>
                      <p className="text-sm text-slate-600 font-medium mt-0.5">{role.userCount} users</p>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled 
                      className="rounded-lg border-gray-300 text-slate-600 text-xs"
                    >
                      <Edit className="w-3.5 h-3.5 mr-1.5" />
                      Edit
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {role.permissions.map((permission) => (
                      <Badge 
                        key={permission} 
                        variant="secondary" 
                        className="text-xs px-2.5 py-1 bg-white border border-gray-200 text-slate-700 font-medium rounded-md"
                      >
                        {permission}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Divider */}
      <div className="border-t border-gray-200 my-2"></div>

      <Card className="bg-white border-gray-200 transition-all duration-300 rounded-lg animate-in fade-in slide-in-from-bottom-5 duration-1000">
        <CardHeader className="border-b border-gray-200 pb-4">
          <CardTitle className="text-lg font-semibold text-slate-800">Permission Matrix</CardTitle>
          <CardDescription className="text-slate-600 mt-1 text-sm">Role-based permissions overview</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="overflow-x-auto rounded-xl">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-200 bg-gray-50/50">
                  <TableHead className="font-semibold text-slate-700">Action</TableHead>
                  <TableHead className="text-center font-semibold text-red-600">Admin</TableHead>
                  <TableHead className="text-center font-semibold text-blue-600">Editor</TableHead>
                  <TableHead className="text-center font-semibold text-green-600">Viewer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  { action: "Create Content", admin: true, editor: true, viewer: false },
                  { action: "Edit Own Content", admin: true, editor: true, viewer: false },
                  { action: "Edit Any Content", admin: true, editor: false, viewer: false },
                  { action: "Delete Content", admin: true, editor: false, viewer: false },
                  { action: "View Content", admin: true, editor: true, viewer: true },
                  { action: "Manage Users", admin: true, editor: false, viewer: false },
                  { action: "View Audit Logs", admin: true, editor: false, viewer: false },
                ].map((row, index) => (
                  <TableRow 
                    key={row.action} 
                    className={`border-gray-100 hover:bg-gray-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}
                  >
                    <TableCell className="font-semibold text-slate-800">{row.action}</TableCell>
                    <TableCell className="text-center">
                      <Badge 
                        variant={row.admin ? "default" : "secondary"}
                        className={`rounded-md w-7 h-7 flex items-center justify-center text-sm ${
                          row.admin 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}
                      >
                        {row.admin ? "✓" : "✗"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge 
                        variant={row.editor ? "default" : "secondary"}
                        className={`rounded-md w-7 h-7 flex items-center justify-center text-sm ${
                          row.editor 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}
                      >
                        {row.editor ? "✓" : "✗"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge 
                        variant={row.viewer ? "default" : "secondary"}
                        className={`rounded-md w-7 h-7 flex items-center justify-center text-sm ${
                          row.viewer 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}
                      >
                        {row.viewer ? "✓" : "✗"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
