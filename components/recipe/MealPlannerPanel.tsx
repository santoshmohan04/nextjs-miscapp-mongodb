"use client";

import { useCallback, useEffect, useState } from "react";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Col from "react-bootstrap/Col";
import Form from "react-bootstrap/Form";
import ListGroup from "react-bootstrap/ListGroup";
import Row from "react-bootstrap/Row";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

interface RecipeOption {
  _id: string;
  name: string;
}

interface GroceryItem {
  name: string;
  amount: number;
}

export default function MealPlannerPanel({ recipes }: { recipes: RecipeOption[] }) {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<Record<string, { _id: string; name: string } | null>>({});
  const [groceryList, setGroceryList] = useState<GroceryItem[]>([]);
  const [savingDay, setSavingDay] = useState<string | null>(null);

  const loadPlan = useCallback(async () => {
    try {
      const res = await fetch("/api/meal-plan", { credentials: "include" });
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        setDays(json.data.days ?? {});
        setGroceryList(Array.isArray(json.data.groceryList) ? json.data.groceryList : []);
      }
    } catch {
      // ignore non-blocking planner load error
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadPlan();
    }
  }, [open, loadPlan]);

  const updateDay = async (day: string, recipeId: string) => {
    setSavingDay(day);
    try {
      const res = await fetch("/api/meal-plan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ day, recipeId: recipeId || null }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setDays(json.data.days ?? {});
        setGroceryList(Array.isArray(json.data.groceryList) ? json.data.groceryList : []);
      }
    } finally {
      setSavingDay(null);
    }
  };

  return (
    <Card className="mb-3 surface-card">
      <Card.Header className="d-flex justify-content-between align-items-center">
        <span className="fw-semibold">Weekly Meal Planner & Grocery List</span>
        <Button size="sm" variant="outline-primary" onClick={() => setOpen((v) => !v)}>
          {open ? "Hide Planner" : "Open Planner"}
        </Button>
      </Card.Header>
      {open && (
        <Card.Body>
          <Row className="g-3">
            <Col md={7}>
              <Row className="g-2">
                {DAYS.map((day) => {
                  const selectedId = days[day]?._id ?? "";
                  return (
                    <Col sm={6} key={day}>
                      <Form.Group controlId={`meal-day-${day}`}>
                        <Form.Label className="small fw-semibold mb-1">{day}</Form.Label>
                        <Form.Select
                          size="sm"
                          disabled={savingDay === day}
                          value={selectedId}
                          onChange={(e) => updateDay(day, e.target.value)}
                        >
                          <option value="">None</option>
                          {recipes.map((r) => (
                            <option key={r._id} value={r._id}>
                              {r.name}
                            </option>
                          ))}
                        </Form.Select>
                      </Form.Group>
                    </Col>
                  );
                })}
              </Row>
            </Col>
            <Col md={5}>
              <h6 className="fw-semibold mb-2">Auto-generated Grocery List</h6>
              {groceryList.length === 0 ? (
                <p className="text-muted small mb-0">Select recipes to generate a grocery list.</p>
              ) : (
                <ListGroup variant="flush">
                  {groceryList.map((item) => (
                    <ListGroup.Item key={item.name} className="px-0 py-1 d-flex justify-content-between small">
                      <span>{item.name}</span>
                      <span className="text-muted">{item.amount}</span>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              )}
            </Col>
          </Row>
        </Card.Body>
      )}
    </Card>
  );
}
