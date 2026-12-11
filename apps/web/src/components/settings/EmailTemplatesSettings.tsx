'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, RefreshCw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import api from '@/lib/api';

type EmailTemplateType = 'WELCOME' | 'PASSWORD_RESET' | 'PAYMENT_REMINDER' | 'PAYMENT_RECEIPT' | 'INVITE' | 'ANNOUNCEMENT';

type EmailTemplate = {
  id?: string;
  type: EmailTemplateType;
  name: string;
  subject: string;
  htmlContent: string;
  variables: string[];
  isActive: boolean;
  isCustom: boolean;
};

const TEMPLATE_LABELS: Record<EmailTemplateType, string> = {
  WELCOME: 'Welcome Email',
  PASSWORD_RESET: 'Password Reset',
  PAYMENT_REMINDER: 'Payment Reminder',
  PAYMENT_RECEIPT: 'Payment Receipt',
  INVITE: 'Invitation',
  ANNOUNCEMENT: 'Announcement',
};

const AVAILABLE_BLOCKS = [
  { id: 'heading', label: 'Heading', content: '<h2>{{heading}}</h2>' },
  { id: 'text', label: 'Text Paragraph', content: '<p>{{text}}</p>' },
  { id: 'button', label: 'Button', content: '<a href="{{url}}" style="background:#4F46E5;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;">{{buttonText}}</a>' },
  { id: 'divider', label: 'Divider', content: '<hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;" />' },
  { id: 'spacer', label: 'Spacer', content: '<div style="height: 20px;"></div>' },
  { id: 'table', label: 'Table', content: '<table style="width:100%; border-collapse: collapse;"><tr><td style="padding: 8px; border: 1px solid #e5e7eb;">{{cell1}}</td><td style="padding: 8px; border: 1px solid #e5e7eb;">{{cell2}}</td></tr></table>' },
];

export const EmailTemplatesSettings = () => {
  const queryClient = useQueryClient();
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [previewData, setPreviewData] = useState<EmailTemplate | null>(null);
  const [dragOverBlock, setDragOverBlock] = useState<string | null>(null);

  const { data: templates, isLoading } = useQuery({
    queryKey: ['email-templates'],
    queryFn: async () => (await api.get('/notifications/templates')).data.data as EmailTemplate[],
  });

  const saveMutation = useMutation({
    mutationFn: async (template: EmailTemplate) => {
      await api.patch(`/notifications/templates/${template.type}`, {
        name: template.name,
        subject: template.subject,
        htmlContent: template.htmlContent,
        variables: template.variables,
      });
    },
    onSuccess: () => {
      toast.success('Template saved successfully');
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      setSelectedTemplate(null);
    },
    onError: () => toast.error('Failed to save template'),
  });

  const resetMutation = useMutation({
    mutationFn: async (type: EmailTemplateType) => {
      await api.delete(`/notifications/templates/${type}`);
    },
    onSuccess: () => {
      toast.success('Template reset to default');
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      setSelectedTemplate(null);
    },
    onError: () => toast.error('Failed to reset template'),
  });

  const previewMutation = useMutation({
    mutationFn: async (template: EmailTemplate) => {
      const res = await api.post(`/notifications/templates/${template.type}/preview`, {
        name: template.name,
        subject: template.subject,
        htmlContent: template.htmlContent,
      });
      return res.data.data as { subject: string; htmlContent: string };
    },
    onSuccess: (data) => setPreviewData({ ...selectedTemplate!, subject: data.subject, htmlContent: data.htmlContent } as EmailTemplate),
    onError: () => toast.error('Failed to generate preview'),
  });

  const handleDragStart = (e: React.DragEvent, blockId: string) => {
    e.dataTransfer.setData('text/plain', blockId);
  };

  const handleDragOver = (e: React.DragEvent, blockId: string) => {
    e.preventDefault();
    setDragOverBlock(blockId);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const blockId = e.dataTransfer.getData('text/plain');
    const block = AVAILABLE_BLOCKS.find((b) => b.id === blockId);
    if (block && selectedTemplate) {
      setSelectedTemplate({
        ...selectedTemplate,
        htmlContent: selectedTemplate.htmlContent + block.content,
      });
    }
    setDragOverBlock(null);
  };

  const handleReset = (type: EmailTemplateType) => {
    if (confirm('Are you sure you want to reset this template to the default?')) {
      resetMutation.mutate(type);
    }
  };

  const handlePreview = () => {
    if (selectedTemplate) {
      previewMutation.mutate(selectedTemplate);
    }
  };

  if (isLoading) {
    return <div className="space-y-4">Loading templates...</div>;
  }

  if (!templates?.length) {
    return <div className="space-y-4">No templates available.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Email Templates</h1>
        <p className="text-sm text-muted-foreground">
          Customize email templates for your society. Use the drag-and-drop editor to build your templates.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1 space-y-4">
          <h2 className="text-lg font-medium">Templates</h2>
          <div className="space-y-2">
            {templates.map((template) => (
              <Card
                key={template.type}
                className={`cursor-pointer transition-colors ${
                  selectedTemplate?.type === template.type ? 'ring-2 ring-primary' : ''
                }`}
                onClick={() => setSelectedTemplate(template)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{TEMPLATE_LABELS[template.type]}</p>
                      <p className="text-xs text-muted-foreground">{template.subject}</p>
                    </div>
                    {template.isCustom && <Badge variant="default">Custom</Badge>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <h3 className="text-sm font-medium mt-6">Drag & Drop Blocks</h3>
          <div className="space-y-2">
            {AVAILABLE_BLOCKS.map((block) => (
              <div
                key={block.id}
                draggable
                onDragStart={(e) => handleDragStart(e, block.id)}
                className="p-2 text-xs border rounded cursor-move hover:bg-muted transition-colors"
              >
                {block.label}
              </div>
            ))}
          </div>
        </div>

        <div className="md:col-span-2">
          {selectedTemplate ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {TEMPLATE_LABELS[selectedTemplate.type]}
                  <div className="flex items-center gap-2">
                    {selectedTemplate.isCustom && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleReset(selectedTemplate.type)}
                        disabled={resetMutation.isPending}
                      >
                        <RefreshCw className="h-4 w-4 mr-1" />
                        Reset
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handlePreview}
                      disabled={previewMutation.isPending}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      Preview
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => saveMutation.mutate(selectedTemplate)}
                      disabled={saveMutation.isPending}
                    >
                      <Save className="h-4 w-4 mr-1" />
                      {selectedTemplate.isCustom ? 'Update' : 'Customize'}
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name">Template Name</Label>
                  <Input
                    id="name"
                    value={selectedTemplate.name}
                    onChange={(e) => setSelectedTemplate({ ...selectedTemplate, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="subject">Email Subject</Label>
                  <Input
                    id="subject"
                    value={selectedTemplate.subject}
                    onChange={(e) => setSelectedTemplate({ ...selectedTemplate, subject: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="content">HTML Content</Label>
                  <Textarea
                    id="content"
                    value={selectedTemplate.htmlContent}
                    onChange={(e) => setSelectedTemplate({ ...selectedTemplate, htmlContent: e.target.value })}
                    onDragOver={(e) => handleDragOver(e, 'content')}
                    onDrop={handleDrop}
                    placeholder="Drag blocks here or edit HTML directly..."
                    className="min-h-[200px] font-mono text-sm"
                  />
                </div>
                <div>
                  <Label>Available Variables</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedTemplate.variables.map((variable) => (
                      <Badge key={variable} variant="secondary">
                        {variable}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">Select a template to edit</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Preview Dialog */}
      <Dialog open={!!previewData} onOpenChange={() => setPreviewData(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Email Preview</DialogTitle>
            <DialogDescription>
              This is how your email will look to recipients.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 border rounded-lg p-4 max-h-[500px] overflow-y-auto">
            <div dangerouslySetInnerHTML={{ __html: previewData?.htmlContent || '' }} />
          </div>
          <div className="mt-4">
            <p className="text-sm font-medium">Subject: {previewData?.subject}</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
