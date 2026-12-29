"use client";

import React, { useState } from "react";
import { Container, Row, Col, Offcanvas } from "react-bootstrap";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import Header from "./header";
import KeyboardShortcuts from "./KeyboardShortcuts";
import styles from "./appshell.module.css";

interface AppShellProps {
  children: React.ReactNode;
  pageTitle?: string;
}

export default function AppShell({ children, pageTitle }: AppShellProps) {
  const [sidebarOpenPath, setSidebarOpenPath] = useState<string | null>(null);
  const pathname = usePathname();
  const showSidebar = Boolean(pathname && pathname === sidebarOpenPath);
  const routeTitle = pathname?.startsWith("/notes/")
    ? "Note Detail"
    : pathname?.startsWith("/recipes/")
      ? "Recipe Detail"
      : pathname?.startsWith("/bookmarkslist/")
        ? "Bookmark Detail"
        : ({
            "/home": "Home Dashboard",
            "/recipes": "Recipes",
            "/bookmarkslist": "Bookmarks",
            "/chatapp": "Chat",
            "/notes": "Notes",
            "/profile": "Profile",
            "/authusers": "Admin - Users",
          }[pathname ?? ""] ?? "Misc Apps");

  const handleCloseSidebar = () => setSidebarOpenPath(null);
  const handleToggleSidebar = () => setSidebarOpenPath(showSidebar ? null : pathname);

  return (
    <div className={styles.appShellContainer}>
      <a className="skipLink" href="#main-content">
        Skip to main content
      </a>
      <KeyboardShortcuts />
      {/* Header - Fixed at top */}
      <Header
        pageTitle={pageTitle ?? routeTitle}
        onMenuToggle={handleToggleSidebar}
        menuExpanded={showSidebar}
      />

      {/* Mobile Offcanvas Sidebar - Only show on mobile */}
      <Offcanvas
        id="app-navigation-drawer"
        show={showSidebar}
        onHide={handleCloseSidebar}
        placement="start"
        aria-labelledby="app-navigation-title"
        className={`${styles.offcanvasSidebar} d-lg-none`}
      >
        <Offcanvas.Header closeButton>
          <Offcanvas.Title id="app-navigation-title" className={styles.offcanvasTitle}>
            Menu
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className={styles.offcanvasBody}>
          <Sidebar onLinkClick={handleCloseSidebar} />
        </Offcanvas.Body>
      </Offcanvas>

      {/* Main Layout */}
      <Container fluid className={styles.mainContainer}>
        <Row className={styles.contentRow}>
          {/* Desktop Sidebar - Hidden on mobile */}
          <Col lg={2} className={`${styles.sidebarCol} d-none d-lg-block`}>
            <Sidebar onLinkClick={handleCloseSidebar} />
          </Col>

          {/* Main Content Area */}
          <Col lg={10} className={styles.contentCol}>
            <main id="main-content" className={styles.contentWrapper} tabIndex={-1}>
              {children}
            </main>
          </Col>
        </Row>
      </Container>
    </div>
  );
}
