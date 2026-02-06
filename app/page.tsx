'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Loader2, Menu, X, Send, TrendingUp, TrendingDown, FileText, Users, BarChart3, CheckCircle, XCircle, Clock, AlertTriangle, Bell, Search, ChevronRight, Filter, LayoutGrid, List, Download, RefreshCw, Shield, Database, Activity } from 'lucide-react'
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

// TypeScript Interfaces based on actual test responses
interface CoordinatorResponse {
  status: string
  result: {
    query_summary: string
    sub_agents_engaged: string[]
    aggregated_results: {
      productivity_insights?: string[]
      metrics?: Record<string, any>
      trends?: string[]
      finance?: {
        Q3_budget_allocated?: number
        Q3_actual_spending?: number
        cost_variance_vs_budget?: number
      }
      recommendations?: string[]
    }
    final_answer: string
    sources: string[]
  }
  metadata: {
    agent_name: string
    timestamp: string
  }
}

interface DatabaseQueryResult {
  employee_id: string
  employee_name: string
  projects_completed: number
  tasks_closed: number
  average_task_completion_time_days: number
  hours_logged: number
  performance_rating: number
}

interface AnalyticsResponse {
  status: string
  result: {
    insights: string[]
    metrics: Record<string, Record<string, string>>
    trends: string[]
    visualizations: Array<{
      type: string
      title: string
      x_axis: string | string[]
      y_axis: string
      series?: Array<{ name: string; data: number[] }>
      values?: number[]
    }>
    recommendations: string[]
  }
}

interface ComplianceResponse {
  status: string
  result: {
    access_granted: boolean
    permission_level: string
    restrictions: string[]
    approval_required: boolean
    compliance_notes: string
  }
}

interface MonitoringResponse {
  status: string
  result: {
    scan_summary: string
    issues_detected: string[]
    outdated_files: string[]
    missing_data: string[]
    inefficiencies: string[]
    predictive_alerts: string[]
    optimization_recommendations: string[]
  }
}

interface ApprovalRequest {
  id: string
  requester: string
  department: string
  resource: string
  urgency: 'high' | 'medium' | 'low'
  compliance_status: 'approved' | 'pending' | 'denied'
  timestamp: string
  reason: string
}

interface Resource {
  id: string
  title: string
  type: string
  department: string
  lastAccessed: string
  accessStatus: 'Open' | 'Restricted' | 'Pending'
  tags: string[]
  thumbnail: string
}

// Agent IDs
const AGENTS = {
  coordinator: '698589f1f5dba64760ed7f54',
  dataRetrieval: '698589a5e17e33c11eed19d9',
  databaseQuery: '698589b81caa4e686dd66e5e',
  analytics: '698589c8094c8b2d4207dcf7',
  compliance: '698589dbc613a65b3c41942e',
  authorization: '69858a08ab4bf65a66ad07eb',
  monitoring: '69858a2249f279d47448a5fe'
}

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'resources' | 'analytics' | 'approvals'>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false)
  const [aiMessage, setAiMessage] = useState('')
  const [aiHistory, setAiHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string; data?: any }>>([])
  const [aiLoading, setAiLoading] = useState(false)

  // Dashboard state
  const [kpiData, setKpiData] = useState({
    productivityScore: 87,
    productivityTrend: 'up',
    pendingRequests: 12,
    requestsTrend: 'down',
    resourceUtilization: 76,
    utilizationTrend: 'up'
  })
  const [activityFeed, setActivityFeed] = useState<Array<{ id: string; text: string; time: string; type: string }>>([
    { id: '1', text: 'Sarah Lee completed 5 R&D projects', time: '2h ago', type: 'success' },
    { id: '2', text: 'New access request from john.doe@company.com', time: '4h ago', type: 'warning' },
    { id: '3', text: 'Q3 Finance report generated', time: '6h ago', type: 'info' }
  ])
  const [proactiveAlerts, setProactiveAlerts] = useState<string[]>([])

  // Resources state
  const [resources, setResources] = useState<Resource[]>([
    { id: '1', title: 'Q3 R&D Productivity Report', type: 'PDF', department: 'R&D', lastAccessed: '2024-07-10', accessStatus: 'Open', tags: ['productivity', 'Q3', 'report'], thumbnail: '📊' },
    { id: '2', title: 'Finance Budget 2024', type: 'XLSX', department: 'Finance', lastAccessed: '2024-06-15', accessStatus: 'Restricted', tags: ['finance', 'budget'], thumbnail: '💰' },
    { id: '3', title: 'Employee Performance Reviews', type: 'DOCX', department: 'HR', lastAccessed: '2024-05-20', accessStatus: 'Restricted', tags: ['hr', 'performance'], thumbnail: '👥' }
  ])
  const [resourceView, setResourceView] = useState<'grid' | 'list'>('grid')
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null)
  const [resourceFilters, setResourceFilters] = useState({ department: 'all', fileType: 'all', accessLevel: 'all' })

  // Analytics state
  const [analyticsData, setAnalyticsData] = useState<any>(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [timeRange, setTimeRange] = useState('Q3')

  // Approvals state
  const [approvalRequests, setApprovalRequests] = useState<ApprovalRequest[]>([
    {
      id: '1',
      requester: 'john.doe@company.com',
      department: 'Engineering',
      resource: 'Finance Q3 Reports',
      urgency: 'high',
      compliance_status: 'pending',
      timestamp: '2024-07-10T10:30:00Z',
      reason: 'Need access for cross-department analysis'
    },
    {
      id: '2',
      requester: 'jane.smith@company.com',
      department: 'Marketing',
      resource: 'R&D Project Documentation',
      urgency: 'medium',
      compliance_status: 'pending',
      timestamp: '2024-07-10T09:15:00Z',
      reason: 'Planning Q4 campaign materials'
    }
  ])

  // Load proactive monitoring alerts on mount
  useEffect(() => {
    loadProactiveAlerts()
  }, [])

  const loadProactiveAlerts = async () => {
    const result = await callAIAgent('Scan for outdated files and resource inefficiencies across all departments', AGENTS.monitoring)
    if (result.success && result.response.status === 'success') {
      const data = result.response.result as MonitoringResponse['result']
      setProactiveAlerts(data.predictive_alerts || [])
    }
  }

  const handleAiSubmit = async () => {
    if (!aiMessage.trim()) return

    const userMessage = aiMessage
    setAiMessage('')
    setAiHistory(prev => [...prev, { role: 'user', content: userMessage }])
    setAiLoading(true)

    try {
      const result = await callAIAgent(userMessage, AGENTS.coordinator)

      if (result.success && result.response.status === 'success') {
        const data = result.response.result as CoordinatorResponse['result']
        setAiHistory(prev => [...prev, {
          role: 'assistant',
          content: data.final_answer,
          data: data.aggregated_results
        }])
      } else {
        setAiHistory(prev => [...prev, {
          role: 'assistant',
          content: 'I encountered an issue processing your request. Please try again.'
        }])
      }
    } catch (error) {
      setAiHistory(prev => [...prev, {
        role: 'assistant',
        content: 'An error occurred. Please try again.'
      }])
    } finally {
      setAiLoading(false)
    }
  }

  const loadAnalytics = async () => {
    setAnalyticsLoading(true)
    try {
      const result = await callAIAgent('Analyze R&D productivity trends and compare with finance department metrics', AGENTS.analytics)
      if (result.success && result.response.status === 'success') {
        setAnalyticsData(result.response.result)
      }
    } catch (error) {
      console.error('Analytics load error:', error)
    } finally {
      setAnalyticsLoading(false)
    }
  }

  const handleApprovalAction = async (requestId: string, action: 'approve' | 'deny') => {
    setApprovalRequests(prev => prev.map(req =>
      req.id === requestId
        ? { ...req, compliance_status: action === 'approve' ? 'approved' : 'denied' }
        : req
    ))
  }

  const handleRequestAccess = async (resource: Resource) => {
    // Check compliance first
    const result = await callAIAgent(`Check if user has access to ${resource.title}`, AGENTS.compliance)
    if (result.success && result.response.status === 'success') {
      const complianceData = result.response.result as ComplianceResponse['result']
      if (complianceData.approval_required) {
        // Trigger authorization workflow
        setApprovalRequests(prev => [...prev, {
          id: Date.now().toString(),
          requester: 'current.user@company.com',
          department: 'Current Department',
          resource: resource.title,
          urgency: 'medium',
          compliance_status: 'pending',
          timestamp: new Date().toISOString(),
          reason: 'Requesting access to restricted resource'
        }])
        alert('Access request submitted for approval')
      }
    }
  }

  // Navigation component
  const Sidebar = () => (
    <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-[#1E3A5F] h-screen fixed left-0 top-0 transition-all duration-300 z-40 flex flex-col`}>
      <div className="p-6 flex items-center justify-between border-b border-white/10">
        {sidebarOpen && <h1 className="text-white font-bold text-xl">ERIP</h1>}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="text-white hover:bg-white/10"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        <NavItem icon={<LayoutGrid />} label="Dashboard" screen="dashboard" />
        <NavItem icon={<FileText />} label="Resources" screen="resources" />
        <NavItem icon={<BarChart3 />} label="Analytics" screen="analytics" />
        <NavItem icon={<CheckCircle />} label="Approvals" screen="approvals" />
      </nav>

      <div className="p-4 border-t border-white/10">
        <Button
          className="w-full bg-[#2DD4BF] hover:bg-[#2DD4BF]/90 text-[#1E3A5F] font-semibold"
          onClick={() => setAiDrawerOpen(true)}
        >
          {sidebarOpen ? 'AI Assistant' : <Activity className="h-5 w-5" />}
        </Button>
      </div>
    </div>
  )

  const NavItem = ({ icon, label, screen }: { icon: React.ReactNode; label: string; screen: typeof currentScreen }) => (
    <button
      onClick={() => setCurrentScreen(screen)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
        currentScreen === screen
          ? 'bg-[#2DD4BF] text-[#1E3A5F]'
          : 'text-white/70 hover:bg-white/10 hover:text-white'
      }`}
    >
      <span className="h-5 w-5">{icon}</span>
      {sidebarOpen && <span className="font-medium">{label}</span>}
    </button>
  )

  // Header component
  const Header = () => (
    <div className="h-16 bg-white border-b border-gray-200 fixed top-0 right-0 z-30" style={{ left: sidebarOpen ? '16rem' : '5rem' }}>
      <div className="h-full px-6 flex items-center justify-between">
        <div className="flex-1 max-w-xl">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <Input
              placeholder="Search resources, reports, employees..."
              className="pl-10 border-gray-300"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            {approvalRequests.filter(r => r.compliance_status === 'pending').length > 0 && (
              <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
            )}
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#1E3A5F] flex items-center justify-center text-white font-semibold">
              U
            </div>
            <div className="text-sm">
              <div className="font-semibold">User</div>
              <div className="text-gray-500 text-xs">Manager</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  // Dashboard Screen
  const DashboardScreen = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
        <div className="flex gap-3">
          <Button onClick={loadProactiveAlerts} variant="outline" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 gap-2">
            <FileText className="h-4 w-4" />
            New Request
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* KPI Cards */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Productivity Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-[#2DD4BF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{kpiData.productivityScore}%</div>
            <div className="flex items-center gap-1 text-sm text-green-600 mt-1">
              <TrendingUp className="h-3 w-3" />
              <span>+8% from Q2</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Pending Requests</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{kpiData.pendingRequests}</div>
            <div className="flex items-center gap-1 text-sm text-green-600 mt-1">
              <TrendingDown className="h-3 w-3" />
              <span>-3 from yesterday</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Resource Utilization</CardTitle>
            <Database className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{kpiData.resourceUtilization}%</div>
            <div className="flex items-center gap-1 text-sm text-green-600 mt-1">
              <TrendingUp className="h-3 w-3" />
              <span>+5% this month</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Activity Feed */}
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activityFeed.map(activity => (
                <div key={activity.id} className="flex items-start gap-3 pb-4 border-b last:border-0">
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    activity.type === 'success' ? 'bg-green-500' :
                    activity.type === 'warning' ? 'bg-orange-500' : 'bg-blue-500'
                  }`}></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">{activity.text}</p>
                    <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* AI Insights */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-[#2DD4BF]" />
              Proactive Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {proactiveAlerts.length > 0 ? (
                proactiveAlerts.map((alert, idx) => (
                  <div key={idx} className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                    <p className="text-sm text-gray-700">{alert}</p>
                  </div>
                ))
              ) : (
                <div className="text-sm text-gray-500 text-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
                  Loading insights...
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Approvals Preview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Pending Approvals</CardTitle>
          <Button variant="link" onClick={() => setCurrentScreen('approvals')}>
            View All <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {approvalRequests.filter(r => r.compliance_status === 'pending').slice(0, 3).map(request => (
              <div key={request.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">{request.requester}</div>
                  <div className="text-sm text-gray-600">{request.resource}</div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleApprovalAction(request.id, 'approve')}>
                    Approve
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleApprovalAction(request.id, 'deny')}>
                    Deny
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )

  // Resources Screen
  const ResourcesScreen = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-gray-900">Resource Explorer</h2>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setResourceView(resourceView === 'grid' ? 'list' : 'grid')}>
            {resourceView === 'grid' ? <List className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-6">
        {/* Filter Panel */}
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="h-4 w-4" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Department</label>
              <select
                className="w-full p-2 border border-gray-300 rounded-md text-sm"
                value={resourceFilters.department}
                onChange={(e) => setResourceFilters(prev => ({ ...prev, department: e.target.value }))}
              >
                <option value="all">All Departments</option>
                <option value="R&D">R&D</option>
                <option value="Finance">Finance</option>
                <option value="HR">HR</option>
                <option value="Marketing">Marketing</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">File Type</label>
              <select
                className="w-full p-2 border border-gray-300 rounded-md text-sm"
                value={resourceFilters.fileType}
                onChange={(e) => setResourceFilters(prev => ({ ...prev, fileType: e.target.value }))}
              >
                <option value="all">All Types</option>
                <option value="PDF">PDF</option>
                <option value="XLSX">Excel</option>
                <option value="DOCX">Word</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Access Level</label>
              <select
                className="w-full p-2 border border-gray-300 rounded-md text-sm"
                value={resourceFilters.accessLevel}
                onChange={(e) => setResourceFilters(prev => ({ ...prev, accessLevel: e.target.value }))}
              >
                <option value="all">All Levels</option>
                <option value="Open">Open</option>
                <option value="Restricted">Restricted</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Resources Grid/List */}
        <div className="col-span-2">
          <div className={resourceView === 'grid' ? 'grid grid-cols-2 gap-4' : 'space-y-3'}>
            {resources.map(resource => (
              <Card
                key={resource.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => setSelectedResource(resource)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="text-4xl">{resource.thumbnail}</div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">{resource.title}</h3>
                      <p className="text-sm text-gray-600">{resource.department}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          resource.accessStatus === 'Open' ? 'bg-green-100 text-green-700' :
                          resource.accessStatus === 'Restricted' ? 'bg-red-100 text-red-700' :
                          'bg-orange-100 text-orange-700'
                        }`}>
                          {resource.accessStatus}
                        </span>
                        <span className="text-xs text-gray-500">{resource.type}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Preview Pane */}
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Preview</CardTitle>
          </CardHeader>
          <CardContent>
            {selectedResource ? (
              <div className="space-y-4">
                <div className="text-6xl text-center py-6">{selectedResource.thumbnail}</div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">{selectedResource.title}</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Department:</span>
                      <span className="font-medium">{selectedResource.department}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Type:</span>
                      <span className="font-medium">{selectedResource.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Last Accessed:</span>
                      <span className="font-medium">{selectedResource.lastAccessed}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status:</span>
                      <span className={`font-medium ${
                        selectedResource.accessStatus === 'Open' ? 'text-green-600' :
                        selectedResource.accessStatus === 'Restricted' ? 'text-red-600' :
                        'text-orange-600'
                      }`}>
                        {selectedResource.accessStatus}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="text-xs text-gray-600 mb-2">Tags:</div>
                    <div className="flex flex-wrap gap-1">
                      {selectedResource.tags.map(tag => (
                        <span key={tag} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                {selectedResource.accessStatus === 'Restricted' && (
                  <Button
                    className="w-full bg-[#2DD4BF] hover:bg-[#2DD4BF]/90 text-[#1E3A5F]"
                    onClick={() => handleRequestAccess(selectedResource)}
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Request Access
                  </Button>
                )}
                {selectedResource.accessStatus === 'Open' && (
                  <Button className="w-full bg-[#1E3A5F] hover:bg-[#1E3A5F]/90">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8 text-sm">
                Select a resource to preview
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )

  // Analytics Screen
  const AnalyticsScreen = () => {
    useEffect(() => {
      if (!analyticsData) {
        loadAnalytics()
      }
    }, [])

    const chartData = analyticsData?.result?.visualizations?.[0]?.series?.map((series: any, idx: number) => ({
      name: `Q${idx + 1}`,
      RD: series.name === 'R&D Output-to-Cost Ratio' ? series.data[idx] : 0,
      Finance: series.name === 'Finance Forecast Accuracy' ? series.data[idx] : 93
    })) || []

    const engagementData = [
      { quarter: 'Q1', RD: 72, Finance: 71 },
      { quarter: 'Q2', RD: 74, Finance: 73 },
      { quarter: 'Q3', RD: 75, Finance: 74 },
      { quarter: 'Q4', RD: 76, Finance: 75 }
    ]

    const departmentData = [
      { name: 'R&D', value: 34 },
      { name: 'Finance', value: 28 },
      { name: 'Marketing', value: 18 },
      { name: 'HR', value: 20 }
    ]

    const COLORS = ['#1E3A5F', '#2DD4BF', '#60A5FA', '#F59E0B']

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h2>
          <div className="flex gap-3">
            <select
              className="px-4 py-2 border border-gray-300 rounded-md"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
            >
              <option value="Q1">Q1 2024</option>
              <option value="Q2">Q2 2024</option>
              <option value="Q3">Q3 2024</option>
              <option value="Q4">Q4 2024</option>
              <option value="custom">Custom Range</option>
            </select>
            <Button className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 gap-2" onClick={loadAnalytics}>
              <Download className="h-4 w-4" />
              Generate Report
            </Button>
          </div>
        </div>

        {analyticsLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-[#2DD4BF]" />
          </div>
        ) : (
          <>
            {/* Key Insights */}
            {analyticsData?.result?.insights && (
              <Card>
                <CardHeader>
                  <CardTitle>Key Insights</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    {analyticsData.result.insights.map((insight: string, idx: number) => (
                      <div key={idx} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                        <TrendingUp className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-gray-700">{insight}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Charts Grid */}
            <div className="grid grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Employee Engagement Trends</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={engagementData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="quarter" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="RD" stroke="#1E3A5F" strokeWidth={2} />
                      <Line type="monotone" dataKey="Finance" stroke="#2DD4BF" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Department Resource Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={departmentData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {departmentData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="col-span-2">
                <CardHeader>
                  <CardTitle>Quarterly Productivity Comparison</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={engagementData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="quarter" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="RD" fill="#1E3A5F" />
                      <Bar dataKey="Finance" fill="#2DD4BF" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Recommendations */}
            {analyticsData?.result?.recommendations && (
              <Card>
                <CardHeader>
                  <CardTitle>Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analyticsData.result.recommendations.map((rec: string, idx: number) => (
                      <div key={idx} className="flex items-start gap-3 p-4 border-l-4 border-[#2DD4BF] bg-gray-50">
                        <CheckCircle className="h-5 w-5 text-[#2DD4BF] mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-gray-700">{rec}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    )
  }

  // Approvals Screen
  const ApprovalsScreen = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-gray-900">Approval Center</h2>
        <div className="flex gap-3">
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-gray-900">
              {approvalRequests.filter(r => r.compliance_status === 'pending').length}
            </div>
            <div className="text-sm text-gray-600 mt-1">Pending Requests</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600">
              {approvalRequests.filter(r => r.compliance_status === 'approved').length}
            </div>
            <div className="text-sm text-gray-600 mt-1">Approved Today</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-red-600">
              {approvalRequests.filter(r => r.compliance_status === 'denied').length}
            </div>
            <div className="text-sm text-gray-600 mt-1">Denied</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Access Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {approvalRequests.map(request => (
              <div key={request.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-gray-900">{request.requester}</h3>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        request.urgency === 'high' ? 'bg-red-100 text-red-700' :
                        request.urgency === 'medium' ? 'bg-orange-100 text-orange-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {request.urgency.toUpperCase()}
                      </span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        request.compliance_status === 'approved' ? 'bg-green-100 text-green-700' :
                        request.compliance_status === 'denied' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {request.compliance_status.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 mb-1">
                      Department: <span className="font-medium">{request.department}</span>
                    </div>
                    <div className="text-sm text-gray-600 mb-2">
                      Resource: <span className="font-medium">{request.resource}</span>
                    </div>
                    <div className="text-sm text-gray-500 italic">{request.reason}</div>
                    <div className="text-xs text-gray-400 mt-2">
                      {new Date(request.timestamp).toLocaleString()}
                    </div>
                  </div>

                  {request.compliance_status === 'pending' && (
                    <div className="flex gap-2 ml-4">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleApprovalAction(request.id, 'approve')}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-300 text-red-600 hover:bg-red-50"
                        onClick={() => handleApprovalAction(request.id, 'deny')}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Deny
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )

  // AI Assistant Drawer
  const AIDrawer = () => (
    <>
      {aiDrawerOpen && (
        <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setAiDrawerOpen(false)} />
      )}
      <div className={`fixed right-0 top-0 h-screen w-96 bg-white shadow-2xl z-50 transform transition-transform duration-300 flex flex-col ${
        aiDrawerOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="h-16 border-b border-gray-200 flex items-center justify-between px-6">
          <h2 className="text-lg font-bold text-gray-900">AI Assistant</h2>
          <Button variant="ghost" size="icon" onClick={() => setAiDrawerOpen(false)}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="p-4 border-b border-gray-200">
          <div className="text-xs text-gray-600 mb-2">Quick Prompts:</div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              onClick={() => setAiMessage('Show Q3 finance summary')}
            >
              Q3 Finance Summary
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              onClick={() => setAiMessage('Compare R&D productivity')}
            >
              Compare R&D
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              onClick={() => setAiMessage('Find outdated files')}
            >
              Find Outdated Files
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {aiHistory.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <Activity className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">Ask anything about company resources...</p>
            </div>
          ) : (
            aiHistory.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-lg p-3 ${
                  msg.role === 'user'
                    ? 'bg-[#1E3A5F] text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}>
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  {msg.data && (
                    <div className="mt-3 pt-3 border-t border-white/20 space-y-2">
                      {msg.data.metrics && (
                        <div className="text-xs">
                          <div className="font-semibold mb-1">Metrics:</div>
                          {Object.entries(msg.data.metrics).slice(0, 3).map(([key, value]) => (
                            <div key={key}>• {key}: {String(value)}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {aiLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-lg p-3">
                <Loader2 className="h-5 w-5 animate-spin text-[#2DD4BF]" />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <Input
              placeholder="Ask anything..."
              value={aiMessage}
              onChange={(e) => setAiMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleAiSubmit()}
              disabled={aiLoading}
            />
            <Button
              onClick={handleAiSubmit}
              disabled={aiLoading || !aiMessage.trim()}
              className="bg-[#2DD4BF] hover:bg-[#2DD4BF]/90 text-[#1E3A5F]"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </>
  )

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Sidebar />
      <AIDrawer />
      <Header />

      <main className="pt-24 px-8 transition-all duration-300" style={{ marginLeft: sidebarOpen ? '16rem' : '5rem' }}>
        <div className="max-w-7xl">
          {currentScreen === 'dashboard' && <DashboardScreen />}
          {currentScreen === 'resources' && <ResourcesScreen />}
          {currentScreen === 'analytics' && <AnalyticsScreen />}
          {currentScreen === 'approvals' && <ApprovalsScreen />}
        </div>
      </main>
    </div>
  )
}
