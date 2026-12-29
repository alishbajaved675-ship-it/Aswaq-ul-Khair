import React from 'react';
import { Award, BookOpen, TrendingUp } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import StatsCard from '../../components/charts/StatsCard';

export default function StudentResults() {
  const { results = [] } = useData();
  const average = results.length ? Math.round(results.reduce((sum, result) => sum + Number(result.marks || 0), 0) / results.length) : 0;
  const highest = results.length ? Math.max(...results.map((result) => Number(result.marks || 0))) : 0;
  return <div><div style={{marginBottom:'2rem'}}><h1 style={{fontSize:'1.5rem',marginBottom:'.25rem'}}>My Results</h1><p style={{color:'var(--text-muted)'}}>Review your assignments, quizzes, midterms, and final examination results.</p></div><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:'1rem',marginBottom:'1.5rem'}}><StatsCard title="Overall Average" value={`${average}%`} icon={<TrendingUp size={20}/>} color="var(--primary)"/><StatsCard title="Highest Score" value={`${highest}%`} icon={<Award size={20}/>} color="var(--accent)"/><StatsCard title="Published Assessments" value={results.length} icon={<BookOpen size={20}/>} color="var(--success)"/></div><div className="glass-card" style={{overflowX:'auto'}}><table className="teacher-table"><thead><tr><th>Subject</th><th>Assessment</th><th>Marks</th><th>Percentage</th><th>Grade</th><th>Date</th></tr></thead><tbody>{results.map((result)=><tr key={result.id}><td><strong>{result.subject}</strong></td><td>{result.assessmentType||'Assignment'}{result.assessmentTitle&&<small style={{display:'block',color:'var(--text-muted)'}}>{result.assessmentTitle}</small>}</td><td>{result.obtainedMarks}/{result.totalMarks}</td><td>{result.marks}%</td><td><strong>{result.grade}</strong></td><td>{result.recordedDate||'—'}</td></tr>)}{!results.length&&<tr><td colSpan="6" style={{textAlign:'center',padding:'3rem',color:'var(--text-muted)'}}>No results have been published yet.</td></tr>}</tbody></table></div></div>;
}
