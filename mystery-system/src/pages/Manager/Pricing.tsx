import { useState, useMemo } from 'react';
import {
  Table, Form, InputNumber, Modal, Card, Progress, Button, Statistic, Row, Col, Tag, Tooltip, message,
} from 'antd';
import { usePricingStore } from '../../stores/pricingStore';
import { useScriptStore } from '../../stores/scriptStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { calculateDynamicPrice, generateWeeklyPriceAdjustment } from '../../utils/pricing';
import type { PricingRule } from '../../types';

const Pricing = () => {
  const { pricingRules, setPricingRule, updatePricingRule, applyDynamicPricing } = usePricingStore();
  const { scripts } = useScriptStore();
  const { addNotification } = useNotificationStore();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PricingRule | null>(null);
  const [form] = Form.useForm();
  const [dynamicConfirmModal, setDynamicConfirmModal] = useState(false);
  const [dynamicTarget, setDynamicTarget] = useState<{ scriptId: string; scriptName: string; adjustment: number; newPrice: number; ruleId: string } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  const scriptMap = useMemo(() => {
    const map: Record<string, string> = {};
    scripts.forEach((s) => { map[s.id] = s.name; });
    return map;
  }, [scripts]);

  const getScriptStats = (scriptId: string) => {
    const script = scripts.find((s) => s.id === scriptId);
    const rule = pricingRules.find((r) => r.scriptId === scriptId);
    if (!script || !rule) return null;
    const bookingRate = Math.min(script.popularity / 100 * 0.8 + 0.2, 1);
    return {
      script,
      rule,
      bookingRate: Math.round(bookingRate * 100),
      popularity: script.popularity,
      currentPrice: calculateDynamicPrice(rule.basePrice, bookingRate, script.popularity / 100, rule.priceAdjustment, rule.minPrice, rule.maxPrice),
    };
  };

  const handleEdit = (rule: PricingRule) => {
    setEditingRule(rule);
    form.setFieldsValue({
      basePrice: rule.basePrice,
      maxCapacity: rule.maxCapacity,
      priceAdjustment: rule.priceAdjustment,
      minPrice: rule.minPrice,
      maxPrice: rule.maxPrice,
    });
    setEditModalOpen(true);
  };

  const handleSave = () => {
    form.validateFields().then((values) => {
      if (editingRule) {
        updatePricingRule(editingRule.id, {
          basePrice: values.basePrice,
          maxCapacity: values.maxCapacity,
          priceAdjustment: values.priceAdjustment,
          minPrice: values.minPrice,
          maxPrice: values.maxPrice,
          adjustmentReason: '手动调整定价规则',
          updatedBy: 'm1',
        });
        addNotification({
          userId: editingRule.storeId,
          type: 'price_adjusted',
          title: '定价规则已更新',
          content: `剧本《${scriptMap[editingRule.scriptId] || editingRule.scriptId}》定价规则已更新，基础价格：¥${values.basePrice}，调整比例：${values.priceAdjustment}%`,
          relatedId: editingRule.id,
          relatedType: 'pricing',
          hasAttachment: false,
        });
      } else {
        setPricingRule({
          scriptId: '',
          storeId: 'store1',
          basePrice: values.basePrice,
          maxCapacity: values.maxCapacity,
          priceAdjustment: values.priceAdjustment,
          adjustmentReason: '新建定价规则',
          updatedBy: 'm1',
          minPrice: values.minPrice,
          maxPrice: values.maxPrice,
        });
      }
      message.success('定价规则已保存');
      setEditModalOpen(false);
      setEditingRule(null);
      form.resetFields();
    });
  };

  const handleDynamicPricing = (scriptId: string) => {
    const script = scripts.find((s) => s.id === scriptId);
    const rule = pricingRules.find((r) => r.scriptId === scriptId);
    if (!script || !rule) return;
    const bookingRate = Math.min(script.popularity / 100 * 0.8 + 0.2, 1);
    const { adjustment } = generateWeeklyPriceAdjustment(scriptId, bookingRate, script.popularity / 100);
    const newPrice = calculateDynamicPrice(rule.basePrice, bookingRate, script.popularity / 100, adjustment, rule.minPrice, rule.maxPrice);
    setDynamicTarget({ scriptId, scriptName: script.name, adjustment, newPrice, ruleId: rule.id });
    setDynamicConfirmModal(true);
  };

  const confirmDynamicPricing = () => {
    if (!dynamicTarget) return;
    const script = scripts.find((s) => s.id === dynamicTarget.scriptId);
    const bookingRate = Math.min((script?.popularity || 0) / 100 * 0.8 + 0.2, 1);
    applyDynamicPricing(dynamicTarget.scriptId, bookingRate, (script?.popularity || 0) / 100);
    addNotification({
      userId: 'm1',
      type: 'price_adjusted',
      title: '动态调价已执行',
      content: `剧本《${dynamicTarget.scriptName}》动态调价完成，调整幅度：${dynamicTarget.adjustment > 0 ? '+' : ''}${dynamicTarget.adjustment}%，新价格：¥${dynamicTarget.newPrice}`,
      relatedId: dynamicTarget.ruleId,
      relatedType: 'pricing',
      hasAttachment: false,
    });
    message.success(`《${dynamicTarget.scriptName}》动态调价完成`);
    setDynamicConfirmModal(false);
    setDynamicTarget(null);
  };

  const handleBulkDynamicPricing = () => {
    setBulkLoading(true);
    const approvedScripts = scripts.filter((s) => s.status === 'approved');
    let count = 0;
    approvedScripts.forEach((script) => {
      const rule = pricingRules.find((r) => r.scriptId === script.id);
      if (!rule) return;
      const bookingRate = Math.min(script.popularity / 100 * 0.8 + 0.2, 1);
      applyDynamicPricing(script.id, bookingRate, script.popularity / 100);
      addNotification({
        userId: 'm1',
        type: 'price_adjusted',
        title: '全店动态调价',
        content: `剧本《${script.name}》已完成动态调价`,
        relatedId: rule.id,
        relatedType: 'pricing',
        hasAttachment: false,
      });
      count++;
    });
    setBulkLoading(false);
    message.success(`全店调价完成，共调整${count}个剧本`);
  };

  const ruleColumns = [
    {
      title: '剧本名称',
      dataIndex: 'scriptId',
      key: 'scriptId',
      width: 160,
      render: (scriptId: string) => scriptMap[scriptId] || scriptId,
    },
    {
      title: '基础价格',
      dataIndex: 'basePrice',
      key: 'basePrice',
      width: 100,
      render: (v: number) => `¥${v}`,
    },
    {
      title: '当前调整',
      dataIndex: 'priceAdjustment',
      key: 'priceAdjustment',
      width: 110,
      render: (v: number) => (
        <Tag color={v > 0 ? 'red' : v < 0 ? 'green' : 'default'}>
          {v > 0 ? '+' : ''}{v}%
        </Tag>
      ),
    },
    {
      title: '最低/最高价格',
      key: 'priceRange',
      width: 140,
      render: (_: unknown, record: PricingRule) => `¥${record.minPrice} - ¥${record.maxPrice}`,
    },
    {
      title: '最大容量',
      dataIndex: 'maxCapacity',
      key: 'maxCapacity',
      width: 90,
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 170,
      render: (t: string) => new Date(t).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: unknown, record: PricingRule) => (
        <Button type="link" size="small" onClick={() => handleEdit(record)}>
          编辑
        </Button>
      ),
    },
  ];

  const scriptStatsList = useMemo(() => {
    return scripts
      .filter((s) => s.status === 'approved')
      .map((s) => getScriptStats(s.id))
      .filter(Boolean);
  }, [scripts, pricingRules]);

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>定价管理</h2>

      <Card title="定价规则设置" style={{ marginBottom: 24 }}>
        <Table
          dataSource={pricingRules}
          columns={ruleColumns}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Card
        title="动态调价"
        extra={
          <Button type="primary" loading={bulkLoading} onClick={handleBulkDynamicPricing}>
            一键全店调价
          </Button>
        }
      >
        <Row gutter={[16, 16]}>
          {scriptStatsList.map((item) => {
            if (!item) return null;
            const { script, rule, bookingRate, popularity, currentPrice } = item;
            return (
              <Col key={script.id} xs={24} sm={12} lg={8}>
                <Card size="small" title={script.name} extra={
                  <Button type="primary" size="small" onClick={() => handleDynamicPricing(script.id)}>
                    执行动态调价
                  </Button>
                }>
                  <Row gutter={16}>
                    <Col span={12}>
                      <Statistic title="当前价格" value={currentPrice} prefix="¥" />
                    </Col>
                    <Col span={12}>
                      <Statistic
                        title="调整幅度"
                        value={rule.priceAdjustment}
                        suffix="%"
                        valueStyle={{ color: rule.priceAdjustment > 0 ? '#cf1322' : rule.priceAdjustment < 0 ? '#3f8600' : undefined }}
                        prefix={rule.priceAdjustment > 0 ? '+' : ''}
                      />
                    </Col>
                  </Row>
                  <div style={{ marginTop: 16 }}>
                    <div style={{ marginBottom: 8 }}>
                      <span>预约率</span>
                      <Progress percent={bookingRate} size="small" status={bookingRate > 80 ? 'exception' : 'active'} />
                    </div>
                    <div>
                      <span>热度</span>
                      <Progress percent={popularity} size="small" status={popularity > 80 ? 'exception' : 'active'} />
                    </div>
                  </div>
                  <Tooltip title={`调整原因：${rule.adjustmentReason}`}>
                    <Tag style={{ marginTop: 8 }} color={rule.priceAdjustment > 0 ? 'orange' : rule.priceAdjustment < 0 ? 'blue' : 'default'}>
                      {rule.adjustmentReason}
                    </Tag>
                  </Tooltip>
                </Card>
              </Col>
            );
          })}
        </Row>
      </Card>

      <Modal
        title={editingRule ? '编辑定价规则' : '新增定价规则'}
        open={editModalOpen}
        onOk={handleSave}
        onCancel={() => { setEditModalOpen(false); setEditingRule(null); form.resetFields(); }}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="basePrice" label="基础价格" rules={[{ required: true, message: '请输入基础价格' }]}>
            <InputNumber min={1} prefix="¥" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="maxCapacity" label="最大容量" rules={[{ required: true, message: '请输入最大容量' }]}>
            <InputNumber min={1} max={20} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="priceAdjustment" label="价格调整比例" rules={[{ required: true, message: '请输入调整比例' }]}>
            <InputNumber min={-50} max={50} suffix="%" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="minPrice" label="最低价格" rules={[{ required: true, message: '请输入最低价格' }]}>
            <InputNumber min={1} prefix="¥" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="maxPrice" label="最高价格" rules={[{ required: true, message: '请输入最高价格' }]}>
            <InputNumber min={1} prefix="¥" style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="确认动态调价"
        open={dynamicConfirmModal}
        onOk={confirmDynamicPricing}
        onCancel={() => { setDynamicConfirmModal(false); setDynamicTarget(null); }}
        okText="确认执行"
        cancelText="取消"
      >
        {dynamicTarget && (
          <div>
            <p>剧本：{dynamicTarget.scriptName}</p>
            <p>
              调整幅度：
              <span style={{ color: dynamicTarget.adjustment > 0 ? '#cf1322' : '#3f8600', fontWeight: 600 }}>
                {dynamicTarget.adjustment > 0 ? '+' : ''}{dynamicTarget.adjustment}%
              </span>
            </p>
            <p>调整后新价格：<strong>¥{dynamicTarget.newPrice}</strong></p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Pricing;
