import React, { useState, useEffect } from 'react';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Slider } from './ui/slider';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Calendar, Search, Loader2, AlertCircle, Globe, ChevronLeft, ChevronRight } from 'lucide-react';

interface College {
  [key: string]: any;
}

const PAGE_SIZE = 100;

// Helper to check multiple possible key variations returned by the database
const getField = (college: College, keys: string[]) => {
  for (const key of keys) {
    if (college[key] !== undefined && college[key] !== null) {
      return college[key];
    }
  }
  return null;
};

export function ExploreColleges() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* ---------- Pagination state ---------- */
  const [currentPage, setCurrentPage] = useState(1);

  /* ---------- Filter states ---------- */
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [selectedCollegeType, setSelectedCollegeType] = useState<string | null>(null);
  const [selectedUniversityName, setSelectedUniversityName] = useState<string | null>(null);
  const [selectedUniversityType, setSelectedUniversityType] = useState<string | null>(null);
  const [yearRange, setYearRange] = useState<[number, number]>([1800, new Date().getFullYear()]);

  /* ---------- Options for selects (fetched once or preloaded) ---------- */
  const [states, setStates] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [collegeTypes, setCollegeTypes] = useState<string[]>([]);
  const [universityNames, setUniversityNames] = useState<string[]>([]);
  const [universityTypes, setUniversityTypes] = useState<string[]>([]);

  // Fetch filter dropdown options on initial mount
  useEffect(() => {
    fetchFilterOptions();
  }, []);

  // Fetch paginated and filtered data whenever filters or page changes
  useEffect(() => {
    fetchColleges();
  }, [currentPage, selectedState, selectedDistrict, selectedCollegeType, selectedUniversityName, selectedUniversityType, yearRange]);

  const fetchFilterOptions = async () => {
    try {
      const url = `https://${projectId}.supabase.co/rest/v1/colleges?select=state,district,college_type,university_name,university_type`;
      const response = await fetch(url, {
        headers: {
          apikey: publicAnonKey,
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });
      if (response.ok) {
        const data: College[] = await response.json();
        const stateSet = new Set<string>();
        const districtSet = new Set<string>();
        const collegeTypeSet = new Set<string>();
        const universityNameSet = new Set<string>();
        const universityTypeSet = new Set<string>();

        data.forEach(college => {
          const state = getField(college, ['State', 'state', 'STATE']);
          const district = getField(college, ['District', 'district', 'DISTRICT']);
          const collegeType = getField(college, ['College Type', 'college_type', 'CollegeType']);
          const uniName = getField(college, ['University Name', 'university_name', 'UniversityName']);
          const uniType = getField(college, ['University Type', 'university_type', 'UniversityType']);

          if (state) stateSet.add(state);
          if (district) districtSet.add(district);
          if (collegeType) collegeTypeSet.add(collegeType);
          if (uniName) universityNameSet.add(uniName);
          if (uniType) universityTypeSet.add(uniType);
        });

        setStates(Array.from(stateSet).sort());
        setDistricts(Array.from(districtSet).sort());
        setCollegeTypes(Array.from(collegeTypeSet).sort());
        setUniversityNames(Array.from(universityNameSet).sort());
        setUniversityTypes(Array.from(universityTypeSet).sort());
      }
    } catch (err) {
      console.error('Failed to fetch filter options:', err);
    }
  };

  const fetchColleges = async () => {
    setLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      
      // Calculate pagination range (0-indexed for Supabase range header)
      const startIndex = (currentPage - 1) * PAGE_SIZE;
      const endIndex = startIndex + PAGE_SIZE - 1;

      // Build PostgREST filter parameters dynamically
      if (selectedState) queryParams.append('state', `eq.${selectedState}`);
      if (selectedDistrict) queryParams.append('district', `eq.${selectedDistrict}`);
      if (selectedCollegeType) queryParams.append('college_type', `eq.${selectedCollegeType}`);
      if (selectedUniversityName) queryParams.append('university_name', `eq.${selectedUniversityName}`);
      if (selectedUniversityType) queryParams.append('university_type', `eq.${selectedUniversityType}`);
      
      queryParams.append('year_of_establishment', `gte.${yearRange[0]}`);
      queryParams.append('year_of_establishment', `lte.${yearRange[1]}`);

      const url = `https://${projectId}.supabase.co/rest/v1/colleges?${queryParams.toString()}`;
      
      const response = await fetch(url, {
        headers: {
          apikey: publicAnonKey,
          Authorization: `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json',
          'Range': `${startIndex}-${endIndex}`,
          'Prefer': 'count=exact',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: College[] = await response.json();
      setColleges(data);

      // Parse total count from the Content-Range header (e.g., "0-99/5420")
      const contentRange = response.headers.get('content-range');
      if (contentRange) {
        const parts = contentRange.split('/');
        if (parts.length === 2) {
          setTotalCount(parseInt(parts[1], 10) || 0);
        }
      }
    } catch (err) {
      console.error('Failed to fetch colleges:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  // Client-side text search filter for name (since instant search feels smoother locally on the current page slice)
  const filteredColleges = colleges.filter(college => {
    const name = getField(college, ['Name', 'name', 'NAME']);
    if (searchTerm && (!name || !String(name).toLowerCase().includes(searchTerm.toLowerCase()))) {
      return false;
    }
    return true;
  });

  const totalPages = Math.ceil(totalCount / PAGE_SIZE) || 1;

  if (loading && colleges.length === 0) {
    return (
      <div className="min-h-[600px] flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <CardHeader>
          <AlertCircle className="h-5 w-5 text-destructive mr-3" />
          <CardTitle>Error Loading Colleges</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-destructive mb-4">{error}</p>
          <Button onClick={fetchColleges} variant="outline">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <div className="p-6 bg-background/50 rounded-lg border border-border">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between sm:flex-wrap gap-4">
          <div className="w-full sm:w-auto">
            <Input
              placeholder="Search college name..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full max-w-xs"
            />
          </div>

          <div className="w-full sm:w-auto">
            <Select
              value={selectedState ?? ''}
              onValueChange={v => {
                setSelectedState(v === '' ? null : v);
                setSelectedDistrict(null);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="State" />
              </SelectTrigger>
              <SelectContent>
                {states.map(state => (
                  <SelectItem key={state} value={state}>
                    {state}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-full sm:w-auto">
            <Select
              value={selectedDistrict ?? ''}
              onValueChange={v => {
                setSelectedDistrict(v === '' ? null : v);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="District" />
              </SelectTrigger>
              <SelectContent>
                {districts.map(district => (
                  <SelectItem key={district} value={district}>
                    {district}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-full sm:w-auto">
            <Select
              value={selectedCollegeType ?? ''}
              onValueChange={v => {
                setSelectedCollegeType(v === '' ? null : v);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="College Type" />
              </SelectTrigger>
              <SelectContent>
                {collegeTypes.map(type => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-full sm:w-auto">
            <Select
              value={selectedUniversityName ?? ''}
              onValueChange={v => {
                setSelectedUniversityName(v === '' ? null : v);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="University Name" />
              </SelectTrigger>
              <SelectContent>
                {universityNames.map(name => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-full sm:w-auto">
            <Select
              value={selectedUniversityType ?? ''}
              onValueChange={v => {
                setSelectedUniversityType(v === '' ? null : v);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="University Type" />
              </SelectTrigger>
              <SelectContent>
                {universityTypes.map(type => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-full sm:w-auto">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4" />
              <span className="text-sm">Year Established</span>
            </div>
            <Slider
              min={1800}
              max={new Date().getFullYear()}
              step={1}
              value={yearRange}
              onValueChange={val => {
                setYearRange(val as [number, number]);
                setCurrentPage(1);
              }}
              className="w-full max-w-xs mt-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{yearRange[0]}</span>
              <span>{yearRange[1]}</span>
            </div>
          </div>

          <div className="w-full sm:w-auto flex items-end">
            <Button
              onClick={() => {
                setSearchTerm('');
                setSelectedState(null);
                setSelectedDistrict(null);
                setSelectedCollegeType(null);
                setSelectedUniversityName(null);
                setSelectedUniversityType(null);
                setYearRange([1800, new Date().getFullYear()]);
                setCurrentPage(1);
              }}
              variant="outline"
            >
              <Search className="h-4 w-4 mr-2" /> Reset
            </Button>
          </div>
        </div>
      </div>

      {/* Table of results */}
      <div className="overflow-x-auto relative">
        {loading && (
          <div className="absolute inset-0 bg-background/40 flex items-center justify-center z-10">
            <Loader2 className="h-6 w-6 text-primary animate-spin" />
          </div>
        )}
        <table className="min-w-full divide-y divide-border">
          <thead>
            <tr className="bg-background/50">
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">College Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">State</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">District</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Website</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Year Established</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">College Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">University Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">University Type</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredColleges.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-4 text-center text-muted-foreground">
                  No colleges match the selected filters.
                </td>
              </tr>
            ) : (
              filteredColleges.map((college, idx) => {
                const name = getField(college, ['Name', 'name', 'NAME']);
                const state = getField(college, ['State', 'state', 'STATE']);
                const district = getField(college, ['District', 'district', 'DISTRICT']);
                const website = getField(college, ['Website', 'website', 'WEBSITE']);
                const yearEst = getField(college, ['Year Of Establishment', 'year_of_establishment', 'Year of Establishment']);
                const collegeType = getField(college, ['College Type', 'college_type', 'CollegeType']);
                const uniName = getField(college, ['University Name', 'university_name', 'UniversityName']);
                const uniType = getField(college, ['University Type', 'university_type', 'UniversityType']);
                const aisheCode = getField(college, ['Aishe Code', 'aishe_code', 'aishecode']);

                return (
                  <tr key={aisheCode ?? idx} className="hover:bg-background/100">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{name ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{state ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{district ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {website ? (
                        <a
                          href={String(website).startsWith('http') ? String(website) : `https://${website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          Visit
                        </a>
                      ) : (
                        <span className="text-muted-foreground">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{yearEst ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{collegeType ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{uniName ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{uniType ?? 'N/A'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination & Summary Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-center text-sm text-muted-foreground gap-4">
        <span>
          Showing page {currentPage} of {totalPages} ({totalCount} total colleges)
        </span>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1 || loading}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages || loading}
          >
            Next <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}