import { useState, useMemo } from 'react';
import {
  Select, Table, Card, Row, Col, Button, Statistic, Space, message, Tooltip,
} from 'antd';
import { useFinanceStore } from '../../stores/financeStore';
import { useScriptStore } from '../../stores/scriptStore';
import type { FinancialRecord } from '../../types';

const scriptOptions = [
  { value: 's1', label: '孤城闭' },
  { value: 's2', label: '雾中花' },
  { value: 's3', label: '长安夜' },
  { value: 's4', label: '暗影迷踪' },
  { value: 's5', label: '风雨渡' },
  { value: 's6', label: '龙吟阁' },
];

const allMonths = ['2025-04', '2025-05', '2025-06'];

const metrics = [
  { key: 'totalSessions', label: '场次数', isHigher: true },
  { key: 'totalBookings', label: '预约数', isHigher: true },
  { key: 'attendanceRate', label: '上座率', isHigher: true, format: (v: number) => `${(v * 100).toFixed(1)}%` },
  { key: 'revenue', label: '收入', isHigher: true, format: (v: number) => `¥${v.toLocaleString()}` },
  { key: 'avgRating', label: '平均评分', isHigher: true, format: (v: number) => v.toFixed(1) },
  { key: 'totalRatings', label: '评分人数', isHigher: true },
  { key: 'popularity', label: '热度', isHigher: true },
  { key: 'avgPrice', label: '单场均价', isHigher: false, format: (v: number) => `¥${v}` },
];

type MetricKey = typeof metrics[number]['key'];

function getMetricValue(record: FinancialRecord & { popularity: number; avgPrice: number }, key: MetricKey) {
  return (record as any)[key] as number;
}

function formatMetric(key: MetricKey, value: number) {
  const m = metrics.find((mt) => mt.key === key);
  if (m?.format) return m.format(value);
  return String(value);
}

const Performance = () => {
  const [selectedScripts, setSelectedScripts] = useState<string[]>(['s1', 's2', 's3']);
  const [compareMonthA, setCompareMonthA] = useState<string>('2025-05');
  const [compareMonthB, setCompareMonthB] = useState<string>('2025-06');
  const { financialRecords, getRecordsByMonth } = useFinanceStore();
  const { scripts } = useScriptStore();

  const enrichedRecords = useMemo(() => {
    return financialRecords.map((r) => {
      const script = scripts.find((s) => s.id === r.scriptId);
      return {
        ...r,
        popularity: script?.popularity || 0,
        avgPrice: r.totalBookings > 0 ? Math.round(r.revenue / r.totalBookings) : 0,
      };
    });
  }, [financialRecords, scripts]);

  const selectedRecords = useMemo(() => {
    return selectedScripts.map((scriptId) => {
      const rec = enrichedRecords.find((r) => r.scriptId === scriptId && r.month === '2025-06');
      return rec || null;
    });
  }, [selectedScripts, enrichedRecords]);

  const comparisonData = useMemo(() => {
    return metrics.map((m) => {
      const values = selectedRecords.map((r) => r ? getMetricValue(r, m.key) : 0);
      const bestIdx = m.isHigher ? values.indexOf(Math.max(...values)) : values.indexOf(Math.min(...values));
      const worstIdx = m.isHigher ? values.indexOf(Math.min(...values.filter((v) => v > 0))) : -1;
      return {
        key: m.key,
        metric: m.label,
        values,
        bestIdx,
        worstIdx: worstIdx >= 0 ? worstIdx : -1,
      };
    });
  }, [selectedRecords]);

  const comparisonColumns = useMemo(() => {
    const cols: {
      title: string;
      dataIndex?: string;
      key: string;
      render?: (text: unknown, record: typeof comparisonData[number]) => React.ReactNode;
    }[] = [
      {
        title: '指标',
        key: 'metric',
        dataIndex: 'metric',
      },
    ];
    selectedScripts.forEach((scriptId, idx) => {
      const name = scriptOptions.find((s) => s.value === scriptId)?.label || scriptId;
      cols.push({
        title: name,
        key: `script_${idx}`,
        render: (_: unknown, record: typeof comparisonData[number]) => {
          const val = record.values[idx];
          const isBest = record.bestIdx === idx;
          const isWorst = record.worstIdx === idx && selectedScripts.length > 1;
          return (
            <span style={{
              color: isBest ? '#3f8600' : isWorst ? '#cf1322' : undefined,
              fontWeight: isBest || isWorst ? 600 : 400,
            }}>
              {formatMetric(record.key as MetricKey, val)}
            </span>
          );
        },
      });
    });
    return cols;
  }, [selectedScripts]);

  const radarDimensions = ['场次数', '上座率', '收入', '平均评分', '热度'];
  const dimensionKeys: MetricKey[] = ['totalSessions', 'attendanceRate', 'revenue', 'avgRating', 'popularity'];

  const maxValues = useMemo(() => {
    return dimensionKeys.map((key) => {
      const all = enrichedRecords.filter((r) => r.month === '2025-06').map((r) => getMetricValue(r, key));
      return Math.max(...all, 1);
    });
  }, [enrichedRecords]);

  const radarData = useMemo(() => {
    return selectedScripts.map((scriptId) => {
      const rec = enrichedRecords.find((r) => r.scriptId === scriptId && r.month === '2025-06');
      const name = scriptOptions.find((s) => s.value === scriptId)?.label || scriptId;
      const scores = dimensionKeys.map((key, i) => {
        const val = rec ? getMetricValue(rec, key) : 0;
        return Math.round((val / maxValues[i]) * 100);
      });
      return { scriptId, name, scores };
    });
  }, [selectedScripts, enrichedRecords, maxValues]);

  const monthARecords = useMemo(() => getRecordsByMonth(compareMonthA), [compareMonthA, financialRecords]);
  const monthBRecords = useMemo(() => getRecordsByMonth(compareMonthB), [compareMonthB, financialRecords]);

  const monthASummary = useMemo(() => ({
    revenue: monthARecords.reduce((s, r) => s + r.revenue, 0),
    sessions: monthARecords.reduce((s, r) => s + r.totalSessions, 0),
    bookings: monthARecords.reduce((s, r) => s + r.totalBookings, 0),
    avgAttendance: monthARecords.length > 0 ? monthARecords.reduce((s, r) => s + r.attendanceRate, 0) / monthARecords.length : 0,
    avgRating: monthARecords.length > 0 ? monthARecords.reduce((s, r) => s + r.avgRating, 0) / monthARecords.length : 0,
  }), [monthARecords]);

  const monthBSummary = useMemo(() => ({
    revenue: monthBRecords.reduce((s, r) => s + r.revenue, 0),
    sessions: monthBRecords.reduce((s, r) => s + r.totalSessions, 0),
    bookings: monthBRecords.reduce((s, r) => s + r.totalBookings, 0),
    avgAttendance: monthBRecords.length > 0 ? monthBRecords.reduce((s, r) => s + r.attendanceRate, 0) / monthBRecords.length : 0,
    avgRating: monthBRecords.length > 0 ? monthBRecords.reduce((s, r) => s + r.avgRating, 0) / monthBRecords.length : 0,
  }), [monthBRecords]);

  const handleExport = () => {
    message.success('对比报表导出成功');
  };

  const monthOptions = allMonths.map((m) => ({ value: m, label: m }));

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>绩效对比</h2>

      <Card style={{ marginBottom: 16 }}>
        <Space>
          <span>选择剧本（2-6个）：</span>
          <Select
            mode="multiple"
            value={selectedScripts}
            onChange={(val) => {
              if (val.length >= 2 && val.length <= 6) setSelectedScripts(val);
            }}
            options={scriptOptions}
            style={{ minWidth: 300 }}
            maxCount={6}
          />
          <Button onClick={handleExport}>导出对比报表</Button>
        </Space>
      </Card>

      <Card title="绩效对比表" style={{ marginBottom: 24 }}>
        <Table
          dataSource={comparisonData}
          rowKey="key"
          columns={comparisonColumns}
          pagination={false}
          size="small"
        />
      </Card>

      <Card title="绩效雷达图" style={{ marginBottom: 24 }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
            <thead>
              <tr>
                <th style={{ padding: '8px 12px', borderBottom: '2px solid #f0f0f0', textAlign: 'left' }}>维度</th>
                {radarData.map((item) => (
                  <th key={item.scriptId} style={{ padding: '8px 12px', borderBottom: '2px solid #f0f0f0', textAlign: 'center' }}>
                    {item.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {radarDimensions.map((dim, dimIdx) => (
                <tr key={dim}>
                  <td style={{ padding: '8px 12px', borderBottom: '1px solid #f0f0f0', fontWeight: 500 }}>{dim}</td>
                  {radarData.map((item) => {
                    const score = item.scores[dimIdx];
                    return (
                      <td key={item.scriptId} style={{ padding: '8px 12px', borderBottom: '1px solid #f0f0f0', textAlign: 'center' }}>
                        <Tooltip title={`${dim}: ${score}分`}>
                          <div style={{
                            width: 60,
                            height: 8,
                            backgroundColor: '#f0f0f0',
                            borderRadius: 4,
                            display: 'inline-block',
                            verticalAlign: 'middle',
                          }}>
                            <div style={{
                              width: `${score}%`,
                              height: '100%',
                              backgroundColor: score >= 80 ? '#52c41a' : score >= 50 ? '#faad14' : '#ff4d4f',
                              borderRadius: 4,
                            }} />
                          </div>
                        </Tooltip>
                        <span style={{ marginLeft: 8 }}>{score}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="历史月份对比">
        <Space style={{ marginBottom: 16 }}>
          <span>月份A：</span>
          <Select value={compareMonthA} onChange={setCompareMonthA} options={monthOptions} style={{ width: 140 }} />
          <span>月份B：</span>
          <Select value={compareMonthB} onChange={setCompareMonthB} options={monthOptions} style={{ width: 140 }} />
        </Space>
        <Row gutter={16}>
          <Col span={12}>
            <Card size="small" title={compareMonthA}>
              <Row gutter={[16, 16]}>
                <Col span={12}>
                  <Statistic title="总收入" value={monthASummary.revenue} prefix="¥" valueStyle={{ color: '#3f8600' }} />
                </Col>
                <Col span={12}>
                  <Statistic title="总场次" value={monthASummary.sessions} />
                </Col>
                <Col span={12}>
                  <Statistic title="总预约" value={monthASummary.bookings} suffix="人" />
                </Col>
                <Col span={12}>
                  <Statistic title="平均上座率" value={Math.round(monthASummary.avgAttendance * 100)} suffix="%" />
                </Col>
                <Col span={12}>
                  <Statistic title="平均评分" value={monthASummary.avgRating} precision={1} />
                </Col>
              </Row>
            </Card>
          </Col>
          <Col span={12}>
            <Card size="small" title={compareMonthB}>
              <Row gutter={[16, 16]}>
                <Col span={12}>
                  <Statistic title="总收入" value={monthBSummary.revenue} prefix="¥" valueStyle={{ color: '#3f8600' }} />
                </Col>
                <Col span={12}>
                  <Statistic title="总场次" value={monthBSummary.sessions} />
                </Col>
                <Col span={12}>
                  <Statistic title="总预约" value={monthBSummary.bookings} suffix="人" />
                </Col>
                <Col span={12}>
                  <Statistic title="平均上座率" value={Math.round(monthBSummary.avgAttendance * 100)} suffix="%" />
                </Col>
                <Col span={12}>
                  <Statistic title="平均评分" value={monthBSummary.avgRating} precision={1} />
                </Col>
              </Row>
            </Card>
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default Performance;
